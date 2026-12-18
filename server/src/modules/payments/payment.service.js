import mongoose from "mongoose";
import connectDB from "../../config/db.js";
import env from "../../config/env.js";
import { getStripe } from "../../config/stripe.js";
import Pickup from "../pickups/pickup.model.js";
import {
  notifyAdmins,
  notifySafely,
} from "../notifications/notification.service.js";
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

  const wasAlreadyPaid =
    pickup.paymentStatus === "PAID" && pickup.requestStatus === "PAID";

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id || null;

  const amount =
    session.amount_total != null
      ? Number((Number(session.amount_total) / 100).toFixed(2))
      : Number(pickup.finalFee || 0);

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
          status: "PAID",
          paidAt: now,
          failureReason: "",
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
  if (pickup.paymentStatus !== "PAID") {
    pickup.paymentStatus = "PAID";
    changed = true;
  }
  if (pickup.requestStatus !== "PAID") {
    pickup.requestStatus = "PAID";
    pickup.status = "PAID";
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

  if (changed) {
    await pickup.save();
  }

  if (!wasAlreadyPaid) {
    const label = pickup.requestNumber || pickup._id.toString();
    await Promise.all([
      notifySafely({
        recipientId: pickup.customerId,
        role: "customer",
        title: "Payment Confirmed",
        message: `Payment of $${amount.toFixed(2)} for request ${label} has been verified.`,
        type: "PAYMENT_PAID",
        relatedRequestId: pickup._id,
      }),
      pickup.assignedOperatorId
        ? notifySafely({
            recipientId: pickup.assignedOperatorId,
            role: "operator",
            title: "Request Ready for Recycling",
            message: `Request ${label} is PAID and ready for material sorting.`,
            type: "PAYMENT_PAID",
            relatedRequestId: pickup._id,
          })
        : Promise.resolve(),
      notifyAdmins({
        title: "Payment Received",
        message: `Verified Stripe payment of $${amount.toFixed(2)} received for ${label}.`,
        type: "PAYMENT_PAID",
        relatedRequestId: pickup._id,
      }),
    ]);
  }

  return Pickup.findById(pickup._id)
    .populate("categoryId", "name slug pricePerKg imageUrl")
    .populate("items.categoryId", "name slug pricePerKg imageUrl")
    .populate("items.recyclingCenterId", "name address operatingHours")
    .populate("areaId", "name city postalCodes")
    .populate("centerId", "name address operatingHours")
    .lean();
}

export async function markSessionFailed(
  session,
  failureReason = "Payment expired or failed"
) {
  if (!session?.id) return null;
  await connectDB();

  const tx = await Transaction.findOneAndUpdate(
    { stripeSessionId: session.id, status: { $ne: "PAID" } },
    { $set: { status: "FAILED", failureReason } },
    { new: true }
  ).lean();

  const metadataPickupId = session?.metadata?.pickupId;
  let pickup = null;
  if (metadataPickupId && mongoose.Types.ObjectId.isValid(metadataPickupId)) {
    pickup = await Pickup.findById(metadataPickupId);
  }
  if (!pickup) {
    pickup = await Pickup.findOne({ stripeSessionId: session.id });
  }

  if (pickup && pickup.paymentStatus !== "PAID") {
    pickup.paymentStatus = "FAILED";
    // Keep requestStatus as AWAITING_PAYMENT so the customer can retry payment
    if (pickup.requestStatus !== "AWAITING_PAYMENT") {
      pickup.requestStatus = "AWAITING_PAYMENT";
      pickup.status = "AWAITING_PAYMENT";
    }
    await pickup.save();

    const label = pickup.requestNumber || pickup._id.toString();
    await notifySafely({
      recipientId: pickup.customerId,
      role: "customer",
      title: "Payment Failed",
      message: `Payment for request ${label} failed or expired. You can retry checkout anytime.`,
      type: "PAYMENT_FAILED",
      relatedRequestId: pickup._id,
    });
  }

  return tx;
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

  if (pickup.requestStatus !== "AWAITING_PAYMENT") {
    throw createHttpError(
      400,
      `Payment is only available when requestStatus is AWAITING_PAYMENT (current: ${pickup.requestStatus})`
    );
  }

  if (pickup.paymentStatus === "PAID") {
    throw createHttpError(400, "This pickup has already been paid");
  }

  const existingPaidTx = await Transaction.findOne({
    pickupId: pickup._id,
    status: "PAID",
  }).lean();

  if (existingPaidTx) {
    throw createHttpError(
      400,
      "A verified payment already exists for this pickup"
    );
  }

  if (pickup.finalFee === null || pickup.finalFee === undefined) {
    throw createHttpError(
      400,
      "Final fee has not been calculated yet from actual collected weights"
    );
  }

  const unitAmount = Math.round(Number(pickup.finalFee) * 100);
  if (!Number.isFinite(unitAmount) || unitAmount < 50) {
    throw createHttpError(
      400,
      "Pickup final fee must be at least $0.50 for Stripe Checkout"
    );
  }

  const clientUrl = (
    process.env.CLIENT_URL ||
    env.CLIENT_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  const categoryName =
    pickup.categoryId?.name || pickup.categoryName || "Waste Collection";
  const label = pickup.requestNumber || pickup._id.toString();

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
            name: `EcoRoute Invoice (${label}) — ${categoryName}`,
            description: `Verified final fee based on collected waste weights`,
          },
        },
      },
    ],
    metadata: {
      pickupId: pickup._id.toString(),
      requestNumber: pickup.requestNumber || "",
      customerId: String(user.id),
    },
    success_url: `${clientUrl}/dashboard/pickups?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${clientUrl}/dashboard/pickups?payment=cancelled`,
  });

  pickup.stripeSessionId = session.id;
  pickup.paymentStatus = "PENDING";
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
        status: "PENDING",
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
    paymentStatus: "PAID",
    pickup,
  };
}

export async function listMyTransactions(userId) {
  await connectDB();

  const docs = await Transaction.find({ customerId: String(userId) })
    .sort({ createdAt: -1 })
    .populate(
      "pickupId",
      "requestNumber requestStatus paymentStatus finalFee estimatedAmount pickupDate scheduledDate address items"
    )
    .lean();

  return docs.map((tx) => {
    const pickup =
      tx.pickupId && typeof tx.pickupId === "object" ? tx.pickupId : null;
    const pickupRefId = pickup?._id
      ? pickup._id.toString()
      : tx.pickupId
        ? String(tx.pickupId)
        : null;

    return {
      _id: tx._id.toString(),
      pickupId: pickupRefId,
      requestNumber: pickup?.requestNumber || null,
      requestStatus: pickup?.requestStatus || null,
      pickupAddress: pickup?.address || "",
      amount: Number(tx.amount || 0),
      currency: (tx.currency || "usd").toUpperCase(),
      paymentMethod: "Stripe Card",
      stripeSessionId: tx.stripeSessionId,
      stripePaymentIntentId: tx.stripePaymentIntentId || null,
      status: tx.status || "PENDING",
      paidAt: tx.paidAt || null,
      failureReason: tx.failureReason || "",
      createdAt: tx.createdAt || null,
      updatedAt: tx.updatedAt || null,
    };
  });
}
