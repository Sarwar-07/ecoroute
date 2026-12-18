import mongoose from "mongoose";
import connectDB from "../../config/db.js";
import WasteCategory from "./category.model.js";

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id, label = "category ID") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error(`Invalid ${label}`);
    err.statusCode = 400;
    throw err;
  }
}

export async function listCategories({ includeInactive = false, search = "" }) {
  await connectDB();

  const filter = {};
  if (!includeInactive) {
    filter.isActive = true;
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [
      { name: regex },
      { description: regex },
      { acceptedExamples: regex },
    ];
  }

  return WasteCategory.find(filter).sort({ name: 1 }).lean();
}

export async function getCategoryByIdOrSlug(idOrSlug) {
  await connectDB();

  const query = mongoose.Types.ObjectId.isValid(idOrSlug)
    ? { $or: [{ _id: idOrSlug }, { slug: String(idOrSlug).toLowerCase() }] }
    : { slug: String(idOrSlug).toLowerCase() };

  const category = await WasteCategory.findOne(query).lean();
  if (!category) {
    const err = new Error("Waste category not found");
    err.statusCode = 404;
    throw err;
  }

  return category;
}

export async function createCategory(payload) {
  await connectDB();

  const computedSlug = payload.slug
    ? slugify(payload.slug)
    : slugify(payload.name);

  if (!computedSlug) {
    const err = new Error("A valid category slug could not be generated");
    err.statusCode = 400;
    throw err;
  }

  return WasteCategory.create({
    ...payload,
    slug: computedSlug,
  });
}

export async function updateCategory(id, payload) {
  assertValidObjectId(id, "category ID");
  await connectDB();

  const updates = { ...payload };
  if (updates.slug) {
    updates.slug = slugify(updates.slug);
  }

  const updated = await WasteCategory.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).lean();

  if (!updated) {
    const err = new Error("Waste category not found");
    err.statusCode = 404;
    throw err;
  }

  return updated;
}

export async function deactivateCategory(id) {
  assertValidObjectId(id, "category ID");
  await connectDB();

  const updated = await WasteCategory.findByIdAndUpdate(
    id,
    { isActive: false },
    { new: true }
  ).lean();

  if (!updated) {
    const err = new Error("Waste category not found");
    err.statusCode = 404;
    throw err;
  }

  return updated;
}
