import mongoose from "mongoose";
import connectDB from "../../config/db.js";
import env from "../../config/env.js";
import { getStripe } from "../../config/stripe.js";
import Pickup from "../pickups/pickup.model.js";
import Transaction from "./transaction.model.js";

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function assertValidObjectId(id, label = "ID") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(400, `Invalid ${label}`);
  }
}

export async function markPickupPaidFromSession(session) {
  await connectDB();

  const metadataPickupId = session?.metadata?.pickupId;
  let pickup = null;

  if (metadataPickupId && mongoose.Types.ObjectId.isValid(metadataPickupId)) {
    pickup = await Pickup.findById(metadataPickupId);
  }

  if (!pickup && session?.id) {
    pickup = await Pickup.findOne({ stripeSessionId: session.id });
  }

  if (!pickup) {
    return null;
  }

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id || null;

  const amount =
    session.amount_total != null
      ? Number((Number(session.amount_total) / 100).toFixed(2))
      : Number(pickup.estimatedAmount || 0);

  const now = new Date();

  try {
    await Transaction.findOneAndUpdate(
      { stripeSessionId: session.id },
      {
        $set: {
          pickupId: pickup._id,
          customerId: pickup.customerId,
          amount,
          currency: session.currency || "usd",
          stripePaymentIntentId: paymentIntentId,
          status: "paid",
          paidAt: now,
        },
        $setOnInsert: {
          stripeSessionId: session.id,
        },
      },
      {
        upsert: true,
        new: true,
      }
    );
  } catch (err) {
    // Ignore duplicate key races from concurrent webhook + verify-session calls
    if (err?.code !== 11000) {
      throw err;
    }
  }

  let changed = false;
  if (pickup.paymentStatus !== "paid") {
    pickup.paymentStatus = "paid";
    changed = true;
  }
  if (pickup.stripeSessionId !== session.id) {
    pickup.stripeSessionId = session.id;
    changed = true;
  }
  if (paymentIntentId && pickup.stripePaymentIntentId !== paymentIntentId) {
    pickup.stripePaymentIntentId = paymentIntentId;
    changed = true;
  }
  if (!pickup.paidAt) {
    pickup.paidAt = now;
    changed = true;
  }
  if (pickup.status === "pending") {
    pickup.status = "confirmed";
    changed = true;
  }

  if (changed) {
    await pickup.save();
  }

  return Pickup.findById(pickup._id)
    .populate("categoryId", "name slug pricePerKg imageUrl")
    .populate("areaId", "name city postalCodes")
    .populate("centerId", "name address operatingHours")
    .lean();
}

export async function markSessionFailed(session) {
  if (!session?.id) return null;
  await connectDB();

  return Transaction.findOneAndUpdate(
    { stripeSessionId: session.id, status: { $ne: "paid" } },
    { $set: { status: "failed" } },
    { new: true }
  ).lean();
}

export async function createCheckoutSession({ pickupId, user }) {
  assertValidObjectId(pickupId, "pickupId");
  await connectDB();

  const pickup = await Pickup.findById(pickupId).populate(
    "categoryId",
    "name pricePerKg"
  );

  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  if (String(pickup.customerId) !== String(user.id)) {
    throw createHttpError(
      403,
      "Forbidden: you can only pay for your own pickup requests"
    );
  }

  if (pickup.paymentStatus === "paid") {
    throw createHttpError(400, "This pickup has already been paid");
  }

  if (pickup.status === "cancelled") {
    throw createHttpError(400, "Cancelled pickups cannot be paid");
  }

  const existingPaidTx = await Transaction.findOne({
    pickupId: pickup._id,
    status: "paid",
  }).lean();

  if (existingPaidTx) {
    throw createHttpError(
      400,
      "A verified payment already exists for this pickup"
    );
  }

  const unitAmount = Math.round(Number(pickup.estimatedAmount || 0) * 100);
  if (!Number.isFinite(unitAmount) || unitAmount < 50) {
    throw createHttpError(
      400,
      "Pickup estimated amount must be at least $0.50 for Stripe Checkout"
    );
  }

  const clientUrl = (
    process.env.CLIENT_URL ||
    env.CLIENT_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  const categoryName =
    pickup.categoryId?.name || pickup.categoryName || "Waste Collection";

  const stripeClient = getStripe();
  const session = await stripeClient.checkout.sessions.create({
    mode: "payment",
    allowed_payment_method_types: ["card"],
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: unitAmount,
          product_data: {
            name: `EcoRoute Pickup — ${categoryName}`,
            description: `Est. ${Number(pickup.estimatedWeightKg).toFixed(1)} kg waste collection`,
          },
        },
      },
    ],
    metadata: {
      pickupId: pickup._id.toString(),
      customerId: String(user.id),
    },
    success_url: `${clientUrl}/dashboard/pickups?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${clientUrl}/dashboard/pickups?payment=cancelled`,
  });

  pickup.stripeSessionId = session.id;
  await pickup.save();

  await Transaction.findOneAndUpdate(
    { stripeSessionId: session.id },
    {
      $setOnInsert: {
        pickupId: pickup._id,
        customerId: String(user.id),
        amount: Number((unitAmount / 100).toFixed(2)),
        currency: "usd",
        stripeSessionId: session.id,
        status: "pending",
      },
    },
    { upsert: true, new: true }
  );

  return {
    url: session.url,
    sessionId: session.id,
  };
}

export async function verifyCheckoutSession({ sessionId, user }) {
  if (!sessionId || typeof sessionId !== "string") {
    throw createHttpError(400, "Missing Stripe sessionId");
  }

  const stripeClient = getStripe();
  const session = await stripeClient.checkout.sessions.retrieve(
    sessionId.trim()
  );

  if (!session) {
    throw createHttpError(404, "Stripe Checkout session not found");
  }

  const metadataCustomerId = session.metadata?.customerId;
  if (
    metadataCustomerId &&
    String(metadataCustomerId) !== String(user.id) &&
    user.role !== "admin"
  ) {
    throw createHttpError(
      403,
      "Forbidden: this payment session belongs to another user"
    );
  }

  if (session.payment_status !== "paid") {
    return {
      paid: false,
      paymentStatus: session.payment_status,
      pickup: null,
    };
  }

  const pickup = await markPickupPaidFromSession(session);
  if (
    pickup &&
    String(pickup.customerId) !== String(user.id) &&
    user.role !== "admin"
  ) {
    throw createHttpError(
      403,
      "Forbidden: this payment session belongs to another user"
    );
  }

  return {
    paid: true,
    paymentStatus: "paid",
    pickup,
  };
}
