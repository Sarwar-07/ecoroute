import mongoose from "mongoose";
import connectDB from "../../config/db.js";
import ServiceArea from "./area.model.js";

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id, label = "service area ID") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error(`Invalid ${label}`);
    err.statusCode = 400;
    throw err;
  }
}

export async function listAreas({ includeInactive = false, search = "" }) {
  await connectDB();

  const filter = {};
  if (!includeInactive) {
    filter.isActive = true;
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ name: regex }, { city: regex }, { postalCodes: regex }];
  }

  return ServiceArea.find(filter).sort({ name: 1 }).lean();
}

export async function createArea(payload) {
  await connectDB();
  return ServiceArea.create(payload);
}

export async function updateArea(id, payload) {
  assertValidObjectId(id, "service area ID");
  await connectDB();

  const updated = await ServiceArea.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  }).lean();

  if (!updated) {
    const err = new Error("Service area not found");
    err.statusCode = 404;
    throw err;
  }

  return updated;
}

export async function deactivateArea(id) {
  assertValidObjectId(id, "service area ID");
  await connectDB();

  const updated = await ServiceArea.findByIdAndUpdate(
    id,
    { isActive: false },
    { new: true }
  ).lean();

  if (!updated) {
    const err = new Error("Service area not found");
    err.statusCode = 404;
    throw err;
  }

  return updated;
}
