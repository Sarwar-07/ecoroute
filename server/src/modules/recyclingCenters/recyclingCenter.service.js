import mongoose from "mongoose";
import connectDB from "../../config/db.js";
import "../areas/area.model.js";
import "../categories/category.model.js";
import RecyclingCenter from "./recyclingCenter.model.js";

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id, label = "ID") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error(`Invalid ${label}`);
    err.statusCode = 400;
    throw err;
  }
}

export async function listRecyclingCenters({
  includeInactive = false,
  areaId = "",
  categoryId = "",
  search = "",
}) {
  await connectDB();

  const filter = {};
  if (!includeInactive) {
    filter.isActive = true;
  }

  if (areaId) {
    assertValidObjectId(areaId, "areaId");
    filter.areaId = areaId;
  }

  if (categoryId) {
    assertValidObjectId(categoryId, "categoryId");
    filter.acceptedCategories = categoryId;
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ name: regex }, { address: regex }];
  }

  return RecyclingCenter.find(filter)
    .populate("areaId", "name city postalCodes isActive")
    .populate("acceptedCategories", "name slug pricePerKg isActive")
    .sort({ name: 1 })
    .lean();
}

export async function createRecyclingCenter(payload) {
  await connectDB();

  const created = await RecyclingCenter.create(payload);
  return RecyclingCenter.findById(created._id)
    .populate("areaId", "name city postalCodes isActive")
    .populate("acceptedCategories", "name slug pricePerKg isActive")
    .lean();
}

export async function updateRecyclingCenter(id, payload) {
  assertValidObjectId(id, "recycling center ID");
  await connectDB();

  const updated = await RecyclingCenter.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  })
    .populate("areaId", "name city postalCodes isActive")
    .populate("acceptedCategories", "name slug pricePerKg isActive")
    .lean();

  if (!updated) {
    const err = new Error("Recycling center not found");
    err.statusCode = 404;
    throw err;
  }

  return updated;
}

export async function deactivateRecyclingCenter(id) {
  assertValidObjectId(id, "recycling center ID");
  await connectDB();

  const updated = await RecyclingCenter.findByIdAndUpdate(
    id,
    { isActive: false },
    { new: true }
  )
    .populate("areaId", "name city postalCodes isActive")
    .populate("acceptedCategories", "name slug pricePerKg isActive")
    .lean();

  if (!updated) {
    const err = new Error("Recycling center not found");
    err.statusCode = 404;
    throw err;
  }

  return updated;
}
