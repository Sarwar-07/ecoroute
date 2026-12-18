import { z } from "zod";
import {
  createArea,
  deactivateArea,
  listAreas,
  updateArea,
} from "./area.service.js";

const createAreaSchema = z.object({
  name: z.string().trim().min(2, "Area name must be at least 2 characters"),
  city: z.string().trim().min(2, "City must be at least 2 characters"),
  postalCodes: z.array(z.string().trim().min(1)).optional().default([]),
  description: z.string().trim().optional().default(""),
  isActive: z.boolean().optional().default(true),
});

const updateAreaSchema = createAreaSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });

export async function getAreas(req, res, next) {
  try {
    const includeInactive =
      req.query.all === "true" && req.user?.role === "admin";
    const search = typeof req.query.search === "string" ? req.query.search : "";

    const areas = await listAreas({ includeInactive, search });
    return res.status(200).json({
      success: true,
      count: areas.length,
      areas,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createAreaHandler(req, res, next) {
  try {
    const parsed = createAreaSchema.parse(req.body);
    const area = await createArea(parsed);
    return res.status(201).json({
      success: true,
      area,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateAreaHandler(req, res, next) {
  try {
    const parsed = updateAreaSchema.parse(req.body);
    const area = await updateArea(req.params.id, parsed);
    return res.status(200).json({
      success: true,
      area,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteAreaHandler(req, res, next) {
  try {
    const area = await deactivateArea(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Service area deactivated",
      area,
    });
  } catch (error) {
    return next(error);
  }
}
