import mongoose from "mongoose";
import { z } from "zod";
import { REQUEST_STATUSES } from "./pickup.model.js";
import {
  approveAndAssignPickup,
  cancelMyPickup,
  collectPickup,
  completePickup,
  createPickup,
  getPickupById,
  getPickupOverviewStats,
  listAllPickups,
  listAssignedPickups,
  listMyPickups,
  processRecycling,
  rejectPickup,
  schedulePickup,
  updatePickupStatus,
} from "./pickup.service.js";

const objectIdString = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: "Invalid ObjectId",
  });

const requestStatusEnum = z.enum(REQUEST_STATUSES);

const createItemSchema = z.object({
  categoryId: objectIdString,
  estimatedWeight: z.coerce
    .number()
    .gt(0, "Estimated weight must be greater than 0 kg")
    .max(10000, "Estimated weight cannot exceed 10,000 kg"),
});

const createPickupSchema = z
  .object({
    items: z.array(createItemSchema).min(1).optional(),
    categoryId: objectIdString.optional(),
    estimatedWeightKg: z.coerce
      .number()
      .gt(0, "Estimated weight must be greater than 0 kg")
      .max(10000, "Estimated weight cannot exceed 10,000 kg")
      .optional(),
    areaId: objectIdString,
    centerId: z
      .union([objectIdString, z.literal(""), z.null()])
      .optional()
      .transform((val) => (val ? val : null)),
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
  })
  .refine(
    (data) =>
      (Array.isArray(data.items) && data.items.length > 0) ||
      (Boolean(data.categoryId) && Number(data.estimatedWeightKg) > 0),
    {
      message:
        "Provide either items[] or categoryId with estimatedWeightKg (> 0)",
    }
  );

const cancelPickupSchema = z.object({
  reason: z.string().trim().max(500).optional().default(""),
});

const approveAssignSchema = z.object({
  assignedOperatorId: z
    .string()
    .trim()
    .min(1, "Please select an active operator"),
  centerId: z
    .union([objectIdString, z.literal(""), z.null()])
    .optional()
    .transform((val) => (val ? val : null)),
});

const rejectSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(3, "Please provide a clear rejection reason")
    .max(500),
});

const scheduleSchema = z.object({
  scheduledDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Please provide a valid scheduled date",
    }),
  scheduledTimeSlot: z
    .string()
    .trim()
    .min(2, "Please provide a scheduled time slot")
    .max(80),
});

const collectItemSchema = z.object({
  itemId: objectIdString.optional(),
  categoryId: objectIdString.optional(),
  actualWeight: z.coerce
    .number()
    .gt(0, "Actual collected weight must be greater than 0 kg")
    .max(10000),
});

const collectSchema = z.object({
  items: z.array(collectItemSchema).min(1).optional(),
  actualWeight: z.coerce.number().gt(0).max(10000).optional(),
  collectionProofUrl: z
    .union([z.string().trim().url("Invalid proof URL"), z.literal("")])
    .optional()
    .default(""),
  collectionNotes: z.string().trim().max(500).optional().default(""),
});

const recycleItemSchema = z.object({
  itemId: objectIdString.optional(),
  categoryId: objectIdString.optional(),
  recyclableWeight: z.coerce.number().min(0),
  nonRecyclableWeight: z.coerce.number().min(0),
  recyclingCenterId: z
    .union([objectIdString, z.literal(""), z.null()])
    .optional()
    .transform((val) => (val ? val : null)),
  processingNotes: z.string().trim().max(500).optional().default(""),
});

const recycleSchema = z.object({
  items: z.array(recycleItemSchema).min(1),
});

const updateStatusSchema = z.object({
  status: requestStatusEnum,
  rejectionReason: z.string().trim().max(500).optional(),
  cancellationReason: z.string().trim().max(500).optional(),
  scheduledDate: z.string().trim().optional(),
  scheduledTimeSlot: z.string().trim().optional(),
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
    const status = rawStatus ? requestStatusEnum.parse(rawStatus) : "";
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
    const parsed = cancelPickupSchema.parse(req.body || {});
    const pickup = await cancelMyPickup({
      id: req.params.id,
      user: req.user,
      reason: parsed.reason,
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

export async function approveAndAssignHandler(req, res, next) {
  try {
    const parsed = approveAssignSchema.parse(req.body);
    const pickup = await approveAndAssignPickup({
      id: req.params.id,
      assignedOperatorId: parsed.assignedOperatorId,
      centerId: parsed.centerId,
    });
    return res.status(200).json({
      success: true,
      message: "Pickup approved and operator assigned",
      pickup,
    });
  } catch (error) {
    return next(error);
  }
}

export async function rejectPickupHandler(req, res, next) {
  try {
    const parsed = rejectSchema.parse(req.body);
    const pickup = await rejectPickup({
      id: req.params.id,
      rejectionReason: parsed.rejectionReason,
    });
    return res.status(200).json({
      success: true,
      message: "Pickup request rejected",
      pickup,
    });
  } catch (error) {
    return next(error);
  }
}

export async function schedulePickupHandler(req, res, next) {
  try {
    const parsed = scheduleSchema.parse(req.body);
    const pickup = await schedulePickup({
      id: req.params.id,
      scheduledDate: parsed.scheduledDate,
      scheduledTimeSlot: parsed.scheduledTimeSlot,
      user: req.user,
    });
    return res.status(200).json({
      success: true,
      message: "Pickup scheduled",
      pickup,
    });
  } catch (error) {
    return next(error);
  }
}

export async function collectPickupHandler(req, res, next) {
  try {
    const parsed = collectSchema.parse(req.body);
    const pickup = await collectPickup({
      id: req.params.id,
      items: parsed.items,
      actualWeight: parsed.actualWeight,
      collectionProofUrl: parsed.collectionProofUrl,
      collectionNotes: parsed.collectionNotes,
      user: req.user,
    });
    return res.status(200).json({
      success: true,
      message: "Actual weights recorded and final fee calculated",
      pickup,
    });
  } catch (error) {
    return next(error);
  }
}

export async function processRecyclingHandler(req, res, next) {
  try {
    const parsed = recycleSchema.parse(req.body);
    const pickup = await processRecycling({
      id: req.params.id,
      items: parsed.items,
      user: req.user,
    });
    return res.status(200).json({
      success: true,
      message: "Recycling sorting weights recorded",
      pickup,
    });
  } catch (error) {
    return next(error);
  }
}

export async function completePickupHandler(req, res, next) {
  try {
    const pickup = await completePickup({
      id: req.params.id,
      user: req.user,
    });
    return res.status(200).json({
      success: true,
      message: "Pickup request marked COMPLETED",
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
      payload: parsed,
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
