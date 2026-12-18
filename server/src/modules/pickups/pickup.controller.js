import mongoose from "mongoose";
import { z } from "zod";
import {
  assignPickupOperator,
  cancelMyPickup,
  createPickup,
  getPickupById,
  getPickupOverviewStats,
  listAllPickups,
  listAssignedPickups,
  listMyPickups,
  updatePickupStatus,
} from "./pickup.service.js";

const objectIdString = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: "Invalid ObjectId",
  });

const pickupStatusEnum = z.enum([
  "pending",
  "confirmed",
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
]);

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

const updateStatusSchema = z.object({
  status: z.enum([
    "confirmed",
    "assigned",
    "in_progress",
    "completed",
    "cancelled",
  ]),
});

const assignOperatorSchema = z.object({
  assignedOperatorId: z
    .string()
    .trim()
    .min(1, "Please select an active operator"),
  centerId: z
    .union([objectIdString, z.literal(""), z.null()])
    .optional()
    .transform((val) => (val ? val : null)),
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

export async function getAllPickupsHandler(req, res, next) {
  try {
    const rawStatus =
      typeof req.query.status === "string" ? req.query.status.trim() : "";
    const status = rawStatus ? pickupStatusEnum.parse(rawStatus) : "";
    const areaId =
      typeof req.query.areaId === "string" ? req.query.areaId.trim() : "";
    const search =
      typeof req.query.search === "string" ? req.query.search : "";

    const pickups = await listAllPickups({ status, areaId, search });
    return res.status(200).json({
      success: true,
      count: pickups.length,
      pickups,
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

export async function getAssignedPickupsHandler(req, res, next) {
  try {
    const pickups = await listAssignedPickups(req.user.id);
    return res.status(200).json({
      success: true,
      count: pickups.length,
      pickups,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getOverviewStatsHandler(req, res, next) {
  try {
    const stats = await getPickupOverviewStats();
    return res.status(200).json({
      success: true,
      stats,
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

export async function updatePickupStatusHandler(req, res, next) {
  try {
    const parsed = updateStatusSchema.parse(req.body);
    const pickup = await updatePickupStatus({
      id: req.params.id,
      status: parsed.status,
      user: req.user,
    });
    return res.status(200).json({
      success: true,
      message: "Pickup status updated",
      pickup,
    });
  } catch (error) {
    return next(error);
  }
}

export async function assignPickupHandler(req, res, next) {
  try {
    const parsed = assignOperatorSchema.parse(req.body);
    const pickup = await assignPickupOperator({
      id: req.params.id,
      assignedOperatorId: parsed.assignedOperatorId,
      centerId: parsed.centerId,
    });
    return res.status(200).json({
      success: true,
      message: "Operator assigned to pickup",
      pickup,
    });
  } catch (error) {
    return next(error);
  }
}
