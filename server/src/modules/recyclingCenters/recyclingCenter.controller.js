import mongoose from "mongoose";
import { z } from "zod";
import {
  createRecyclingCenter,
  deactivateRecyclingCenter,
  listRecyclingCenters,
  updateRecyclingCenter,
} from "./recyclingCenter.service.js";

const objectIdString = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: "Invalid ObjectId",
  });

const createRecyclingCenterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Recycling center name must be at least 2 characters"),
  address: z.string().trim().min(5, "Address must be at least 5 characters"),
  areaId: objectIdString.nullable().optional().default(null),
  contactPhone: z.string().trim().optional().default(""),
  acceptedCategories: z.array(objectIdString).optional().default([]),
  capacityKgPerDay: z.coerce
    .number()
    .min(0, "Capacity must be 0 or greater")
    .optional()
    .default(0),
  operatingHours: z
    .string()
    .trim()
    .optional()
    .default("Sat-Thu, 9:00 AM - 6:00 PM"),
  isActive: z.boolean().optional().default(true),
});

const updateRecyclingCenterSchema = createRecyclingCenterSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });

export async function getRecyclingCenters(req, res, next) {
  try {
    const includeInactive =
      req.query.all === "true" && req.user?.role === "admin";
    const areaId =
      typeof req.query.areaId === "string" ? req.query.areaId.trim() : "";
    const categoryId =
      typeof req.query.categoryId === "string"
        ? req.query.categoryId.trim()
        : "";
    const search = typeof req.query.search === "string" ? req.query.search : "";

    const recyclingCenters = await listRecyclingCenters({
      includeInactive,
      areaId,
      categoryId,
      search,
    });

    return res.status(200).json({
      success: true,
      count: recyclingCenters.length,
      recyclingCenters,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createRecyclingCenterHandler(req, res, next) {
  try {
    const parsed = createRecyclingCenterSchema.parse(req.body);
    const recyclingCenter = await createRecyclingCenter(parsed);
    return res.status(201).json({
      success: true,
      recyclingCenter,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateRecyclingCenterHandler(req, res, next) {
  try {
    const parsed = updateRecyclingCenterSchema.parse(req.body);
    const recyclingCenter = await updateRecyclingCenter(req.params.id, parsed);
    return res.status(200).json({
      success: true,
      recyclingCenter,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteRecyclingCenterHandler(req, res, next) {
  try {
    const recyclingCenter = await deactivateRecyclingCenter(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Recycling center deactivated",
      recyclingCenter,
    });
  } catch (error) {
    return next(error);
  }
}
