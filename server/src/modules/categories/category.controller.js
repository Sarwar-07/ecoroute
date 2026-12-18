import { z } from "zod";
import {
  createCategory,
  deactivateCategory,
  getCategoryByIdOrSlug,
  listCategories,
  updateCategory,
} from "./category.service.js";

const createCategorySchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters"),
  slug: z.string().trim().min(1).optional(),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters"),
  pricePerKg: z.coerce
    .number()
    .min(0, "Price per kg must be 0 or greater"),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (val) => /^https?:\/\/.+/i.test(val) || /^\/[a-zA-Z0-9/._-]+$/.test(val),
      "A valid imageUrl or local image path is required"
    ),
  imagePublicId: z.string().trim().optional().default(""),
  acceptedExamples: z.array(z.string().trim().min(1)).optional().default([]),
  guidelines: z.string().trim().optional().default(""),
  isActive: z.boolean().optional().default(true),
});

const updateCategorySchema = createCategorySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });

export async function getCategories(req, res, next) {
  try {
    const includeInactive =
      req.query.all === "true" && req.user?.role === "admin";
    const search = typeof req.query.search === "string" ? req.query.search : "";

    const categories = await listCategories({ includeInactive, search });
    return res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getCategoryById(req, res, next) {
  try {
    const category = await getCategoryByIdOrSlug(req.params.id);
    return res.status(200).json({
      success: true,
      category,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createCategoryHandler(req, res, next) {
  try {
    const parsed = createCategorySchema.parse(req.body);
    const category = await createCategory(parsed);
    return res.status(201).json({
      success: true,
      category,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateCategoryHandler(req, res, next) {
  try {
    const parsed = updateCategorySchema.parse(req.body);
    const category = await updateCategory(req.params.id, parsed);
    return res.status(200).json({
      success: true,
      category,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteCategoryHandler(req, res, next) {
  try {
    const category = await deactivateCategory(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Waste category deactivated",
      category,
    });
  } catch (error) {
    return next(error);
  }
}
