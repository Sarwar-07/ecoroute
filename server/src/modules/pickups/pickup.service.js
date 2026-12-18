import mongoose from "mongoose";
import connectDB from "../../config/db.js";
import WasteCategory from "../categories/category.model.js";
import ServiceArea from "../areas/area.model.js";
import RecyclingCenter from "../recyclingCenters/recyclingCenter.model.js";
import Pickup from "./pickup.model.js";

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

function populatePickupQuery(query) {
  return query
    .populate("categoryId", "name slug pricePerKg imageUrl")
    .populate("areaId", "name city postalCodes")
    .populate("centerId", "name address operatingHours");
}

export async function createPickup({ user, payload }) {
  await connectDB();

  const category = await WasteCategory.findOne({
    _id: payload.categoryId,
    isActive: true,
  }).lean();

  if (!category) {
    throw createHttpError(400, "Selected waste category is missing or inactive");
  }

  const area = await ServiceArea.findOne({
    _id: payload.areaId,
    isActive: true,
  }).lean();

  if (!area) {
    throw createHttpError(400, "Selected service area is missing or inactive");
  }

  let centerId = null;
  if (payload.centerId) {
    const center = await RecyclingCenter.findOne({
      _id: payload.centerId,
      isActive: true,
    }).lean();

    if (!center) {
      throw createHttpError(
        400,
        "Selected recycling center is missing or inactive"
      );
    }
    centerId = center._id;
  }

  const estimatedAmount = Number(
    (Number(category.pricePerKg) * Number(payload.estimatedWeightKg)).toFixed(2)
  );

  const created = await Pickup.create({
    customerId: user.id,
    customerEmail: user.email,
    customerName: user.name || user.email,
    categoryId: category._id,
    categoryName: category.name,
    savedPricePerKg: Number(category.pricePerKg),
    areaId: area._id,
    centerId,
    estimatedWeightKg: Number(payload.estimatedWeightKg),
    estimatedAmount,
    pickupDate: new Date(payload.pickupDate),
    timeSlot: payload.timeSlot,
    address: payload.address,
    notes: payload.notes || "",
    status: "pending",
    paymentStatus: "unpaid",
  });

  return populatePickupQuery(Pickup.findById(created._id)).lean();
}

export async function listMyPickups(customerId) {
  await connectDB();
  return populatePickupQuery(
    Pickup.find({ customerId }).sort({ createdAt: -1 })
  ).lean();
}

export async function getPickupById({ id, user }) {
  assertValidObjectId(id, "pickup ID");
  await connectDB();

  const pickup = await populatePickupQuery(Pickup.findById(id)).lean();
  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  const isOwner = pickup.customerId === user.id;
  const isStaff = user.role === "admin" || user.role === "operator";
  if (!isOwner && !isStaff) {
    throw createHttpError(403, "Forbidden: you do not have access to this pickup");
  }

  return pickup;
}

export async function cancelMyPickup({ id, user }) {
  assertValidObjectId(id, "pickup ID");
  await connectDB();

  const pickup = await Pickup.findById(id);
  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  if (pickup.customerId !== user.id) {
    throw createHttpError(
      403,
      "Forbidden: only the requesting customer can cancel this pickup"
    );
  }

  if (pickup.status !== "pending" || pickup.paymentStatus === "paid") {
    throw createHttpError(
      400,
      "Only pending, unpaid pickup requests can be cancelled"
    );
  }

  pickup.status = "cancelled";
  await pickup.save();

  return populatePickupQuery(Pickup.findById(pickup._id)).lean();
}
