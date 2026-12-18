import mongoose from "mongoose";
import { z } from "zod";
import {
  cancelMyPickup,
  createPickup,
  getPickupById,
  listMyPickups,
} from "./pickup.service.js";

const objectIdString = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: "Invalid ObjectId",
  });

const createPickupSchema = z.object({
  categoryId: objectIdString,
  areaId: objectIdString,
  centerId: z
    .union([objectIdString, z.literal(""), z.null()])
    .optional()
    .transform((val) => (val ? val : null)),
  estimatedWeightKg: z.coerce
    .number()
    .gt(0, "Estimated weight must be greater than 0 kg")
    .max(10000, "Estimated weight cannot exceed 10,000 kg"),
  pickupDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Please provide a valid pickup date",
    }),
  timeSlot: z
    .string()
    .trim()
    .min(2, "Please select a pickup time slot")
    .max(60),
  address: z
    .string()
    .trim()
    .min(5, "Pickup address must be at least 5 characters")
    .max(300),
  notes: z.string().trim().max(500).optional().default(""),
});

export async function createPickupHandler(req, res, next) {
  try {
    const parsed = createPickupSchema.parse(req.body);
    const pickup = await createPickup({ user: req.user, payload: parsed });
    return res.status(201).json({
      success: true,
      pickup,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyPickupsHandler(req, res, next) {
  try {
    const pickups = await listMyPickups(req.user.id);
    return res.status(200).json({
      success: true,
      count: pickups.length,
      pickups,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getPickupByIdHandler(req, res, next) {
  try {
    const pickup = await getPickupById({
      id: req.params.id,
      user: req.user,
    });
    return res.status(200).json({
      success: true,
      pickup,
    });
  } catch (error) {
    return next(error);
  }
}

export async function cancelPickupHandler(req, res, next) {
  try {
    const pickup = await cancelMyPickup({
      id: req.params.id,
      user: req.user,
    });
    return res.status(200).json({
      success: true,
      message: "Pickup request cancelled",
      pickup,
    });
  } catch (error) {
    return next(error);
  }
}
