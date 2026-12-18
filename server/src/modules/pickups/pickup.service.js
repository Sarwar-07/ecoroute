import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import connectDB from "../../config/db.js";
import WasteCategory from "../categories/category.model.js";
import ServiceArea from "../areas/area.model.js";
import RecyclingCenter from "../recyclingCenters/recyclingCenter.model.js";
import { findUserById, findUsersByIds } from "../users/user.service.js";
import {
  notifyAdmins,
  notifySafely,
} from "../notifications/notification.service.js";
import Pickup, { REQUEST_STATUSES } from "./pickup.model.js";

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

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function weightsEqual(a, b) {
  return Math.round(Number(a) * 1000) === Math.round(Number(b) * 1000);
}

function generateRequestNumber() {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `REQ-${yyyy}${mm}${dd}-${suffix}`;
}

function populatePickupQuery(query) {
  return query
    .populate("categoryId", "name slug pricePerKg imageUrl")
    .populate("items.categoryId", "name slug pricePerKg imageUrl")
    .populate("items.recyclingCenterId", "name address operatingHours")
    .populate("areaId", "name city postalCodes")
    .populate("centerId", "name address operatingHours");
}

async function attachAssignedOperatorNames(pickups) {
  if (!Array.isArray(pickups) || pickups.length === 0) return pickups;

  const operatorIds = pickups
    .map((p) => p.assignedOperatorId)
    .filter(Boolean);
  if (operatorIds.length === 0) return pickups;

  const operatorsById = await findUsersByIds(operatorIds);
  return pickups.map((p) => {
    const op = p.assignedOperatorId
      ? operatorsById.get(String(p.assignedOperatorId))
      : null;
    return {
      ...p,
      assignedOperatorName: op ? op.name || op.email : null,
    };
  });
}

function assertAssignedOperator(pickup, user) {
  if (
    !pickup.assignedOperatorId ||
    String(pickup.assignedOperatorId) !== String(user.id)
  ) {
    throw createHttpError(
      403,
      "Forbidden: only the assigned operator can perform this action"
    );
  }
}

export async function createPickup({ user, payload }) {
  await connectDB();

  const rawItems =
    Array.isArray(payload.items) && payload.items.length > 0
      ? payload.items
      : [
          {
            categoryId: payload.categoryId,
            estimatedWeight: payload.estimatedWeightKg,
          },
        ];

  const categoryIds = [
    ...new Set(rawItems.map((item) => String(item.categoryId))),
  ];
  const categories = await WasteCategory.find({
    _id: { $in: categoryIds },
    isActive: true,
  }).lean();

  const categoryMap = new Map(categories.map((c) => [c._id.toString(), c]));
  for (const catId of categoryIds) {
    if (!categoryMap.has(catId)) {
      throw createHttpError(
        400,
        "One or more selected waste categories are missing or inactive"
      );
    }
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

  const builtItems = rawItems.map((entry) => {
    const category = categoryMap.get(String(entry.categoryId));
    return {
      categoryId: category._id,
      categoryName: category.name,
      savedPricePerKg: Number(category.pricePerKg),
      estimatedWeight: Number(entry.estimatedWeight),
      actualWeight: null,
      recyclableWeight: null,
      nonRecyclableWeight: null,
      recyclingCenterId: null,
      processingNotes: "",
      processingStatus: "PENDING",
    };
  });

  const totalEstimatedWeight = Number(
    builtItems.reduce((sum, item) => sum + item.estimatedWeight, 0).toFixed(2)
  );
  const estimatedAmount = Number(
    builtItems
      .reduce((sum, item) => sum + item.estimatedWeight * item.savedPricePerKg, 0)
      .toFixed(2)
  );

  let created = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      created = await Pickup.create({
        requestNumber: generateRequestNumber(),
        customerId: user.id,
        customerEmail: user.email,
        customerName: user.name || user.email,
        items: builtItems,
        categoryId: builtItems[0].categoryId,
        categoryName: builtItems.map((i) => i.categoryName).join(", "),
        savedPricePerKg: builtItems[0].savedPricePerKg,
        estimatedWeightKg: totalEstimatedWeight,
        areaId: area._id,
        centerId,
        estimatedAmount,
        pickupDate: new Date(payload.pickupDate),
        timeSlot: payload.timeSlot,
        address: payload.address,
        notes: payload.notes || "",
        requestStatus: "REQUESTED",
        status: "REQUESTED",
        paymentStatus: "UNPAID",
      });
      break;
    } catch (err) {
      if (err?.code === 11000 && err?.keyPattern?.requestNumber && attempt < 4) {
        continue;
      }
      throw err;
    }
  }

  await Promise.all([
    notifySafely({
      recipientId: user.id,
      role: "customer",
      title: "Pickup Request Submitted",
      message: `Your request ${created.requestNumber} has been submitted and is awaiting admin review.`,
      type: "REQUEST_CREATED",
      relatedRequestId: created._id,
    }),
    notifyAdmins({
      title: "New Pickup Request",
      message: `${user.name || user.email} submitted ${created.requestNumber} (${totalEstimatedWeight} kg est.).`,
      type: "REQUEST_CREATED",
      relatedRequestId: created._id,
    }),
  ]);

  return populatePickupQuery(Pickup.findById(created._id)).lean();
}

export async function listMyPickups(customerId) {
  await connectDB();
  return populatePickupQuery(
    Pickup.find({ customerId }).sort({ createdAt: -1 })
  ).lean();
}

export async function listAllPickups({ status = "", areaId = "", search = "" }) {
  await connectDB();

  const filter = {};
  if (status) {
    filter.requestStatus = status;
  }
  if (areaId) {
    assertValidObjectId(areaId, "areaId");
    filter.areaId = areaId;
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [
      { requestNumber: regex },
      { customerName: regex },
      { customerEmail: regex },
      { address: regex },
      { categoryName: regex },
    ];
  }

  const pickups = await populatePickupQuery(
    Pickup.find(filter).sort({ createdAt: -1 })
  ).lean();

  return attachAssignedOperatorNames(pickups);
}

export async function listAssignedPickups(operatorId) {
  await connectDB();
  return populatePickupQuery(
    Pickup.find({ assignedOperatorId: operatorId }).sort({
      scheduledDate: 1,
      pickupDate: 1,
      createdAt: -1,
    })
  ).lean();
}

export async function getPickupById({ id, user }) {
  assertValidObjectId(id, "pickup ID");
  await connectDB();

  const pickup = await populatePickupQuery(Pickup.findById(id)).lean();
  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  const isOwner = String(pickup.customerId) === String(user.id);
  const isAdmin = user.role === "admin";
  const isAssignedOperator =
    user.role === "operator" &&
    String(pickup.assignedOperatorId || "") === String(user.id);

  if (!isOwner && !isAdmin && !isAssignedOperator) {
    throw createHttpError(
      403,
      "Forbidden: you do not have access to this pickup"
    );
  }

  const [enriched] = await attachAssignedOperatorNames([pickup]);
  return enriched;
}

export async function cancelMyPickup({ id, user, reason = "" }) {
  assertValidObjectId(id, "pickup ID");
  await connectDB();

  const pickup = await Pickup.findById(id);
  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  const isOwner = String(pickup.customerId) === String(user.id);
  const isAdmin = user.role === "admin";
  if (!isOwner && !isAdmin) {
    throw createHttpError(
      403,
      "Forbidden: only the requesting customer or an admin can cancel this pickup"
    );
  }

  const cancellableStatuses = new Set(["REQUESTED", "APPROVED", "SCHEDULED"]);
  if (
    !cancellableStatuses.has(pickup.requestStatus) ||
    pickup.paymentStatus === "PAID"
  ) {
    throw createHttpError(
      400,
      "Requests can only be cancelled at REQUESTED, APPROVED, or SCHEDULED before payment"
    );
  }

  pickup.requestStatus = "CANCELLED";
  pickup.status = "CANCELLED";
  if (reason) {
    pickup.cancellationReason = reason;
  }
  await pickup.save();

  const label = pickup.requestNumber || pickup._id.toString();
  await Promise.all([
    notifySafely({
      recipientId: pickup.customerId,
      role: "customer",
      title: "Pickup Request Cancelled",
      message: `Request ${label} has been cancelled.`,
      type: "REQUEST_CANCELLED",
      relatedRequestId: pickup._id,
    }),
    pickup.assignedOperatorId
      ? notifySafely({
          recipientId: pickup.assignedOperatorId,
          role: "operator",
          title: "Assigned Pickup Cancelled",
          message: `Request ${label} was cancelled before collection.`,
          type: "REQUEST_CANCELLED",
          relatedRequestId: pickup._id,
        })
      : Promise.resolve(),
  ]);

  const populated = await populatePickupQuery(
    Pickup.findById(pickup._id)
  ).lean();
  const [enriched] = await attachAssignedOperatorNames([populated]);
  return enriched;
}

export async function approveAndAssignPickup({
  id,
  assignedOperatorId,
  centerId,
}) {
  assertValidObjectId(id, "pickup ID");
  await connectDB();

  const pickup = await Pickup.findById(id);
  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  const assignableStatuses = new Set(["REQUESTED", "APPROVED", "SCHEDULED"]);
  if (!assignableStatuses.has(pickup.requestStatus)) {
    throw createHttpError(
      400,
      `Cannot approve or assign an operator when status is ${pickup.requestStatus}`
    );
  }

  const operator = await findUserById(assignedOperatorId);
  if (!operator || operator.role !== "operator" || !operator.isActive) {
    throw createHttpError(
      400,
      "Selected user must be an active operator account"
    );
  }

  if (centerId) {
    assertValidObjectId(centerId, "centerId");
    const center = await RecyclingCenter.findOne({
      _id: centerId,
      isActive: true,
    }).lean();
    if (!center) {
      throw createHttpError(
        400,
        "Selected recycling center is missing or inactive"
      );
    }
    pickup.centerId = center._id;
  }

  const wasScheduled = pickup.requestStatus === "SCHEDULED";
  pickup.assignedOperatorId = operator.id;
  pickup.requestStatus = wasScheduled ? "SCHEDULED" : "APPROVED";
  pickup.status = pickup.requestStatus;
  await pickup.save();

  const label = pickup.requestNumber || pickup._id.toString();
  await Promise.all([
    notifySafely({
      recipientId: pickup.customerId,
      role: "customer",
      title: wasScheduled ? "Operator Reassigned" : "Pickup Request Approved",
      message: `Request ${label} is assigned to operator ${operator.name || operator.email}.`,
      type: "REQUEST_APPROVED",
      relatedRequestId: pickup._id,
    }),
    notifySafely({
      recipientId: operator.id,
      role: "operator",
      title: "New Pickup Assignment",
      message: `You have been assigned pickup request ${label}.`,
      type: "REQUEST_APPROVED",
      relatedRequestId: pickup._id,
    }),
  ]);

  const populated = await populatePickupQuery(
    Pickup.findById(pickup._id)
  ).lean();
  return {
    ...populated,
    assignedOperatorName: operator.name || operator.email,
  };
}

export async function rejectPickup({ id, rejectionReason }) {
  assertValidObjectId(id, "pickup ID");
  await connectDB();

  const pickup = await Pickup.findById(id);
  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  if (!["REQUESTED", "APPROVED"].includes(pickup.requestStatus)) {
    throw createHttpError(
      400,
      `Only REQUESTED or APPROVED requests can be rejected (current: ${pickup.requestStatus})`
    );
  }

  pickup.requestStatus = "REJECTED";
  pickup.status = "REJECTED";
  pickup.rejectionReason = rejectionReason.trim();
  await pickup.save();

  const label = pickup.requestNumber || pickup._id.toString();
  await notifySafely({
    recipientId: pickup.customerId,
    role: "customer",
    title: "Pickup Request Rejected",
    message: `Request ${label} was rejected: ${pickup.rejectionReason}`,
    type: "REQUEST_REJECTED",
    relatedRequestId: pickup._id,
  });

  const populated = await populatePickupQuery(
    Pickup.findById(pickup._id)
  ).lean();
  const [enriched] = await attachAssignedOperatorNames([populated]);
  return enriched;
}

export async function schedulePickup({
  id,
  scheduledDate,
  scheduledTimeSlot,
  user,
}) {
  assertValidObjectId(id, "pickup ID");
  await connectDB();

  const pickup = await Pickup.findById(id);
  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  assertAssignedOperator(pickup, user);

  if (!["APPROVED", "SCHEDULED"].includes(pickup.requestStatus)) {
    throw createHttpError(
      400,
      `Only APPROVED or SCHEDULED requests can be scheduled (current: ${pickup.requestStatus})`
    );
  }

  pickup.scheduledDate = new Date(scheduledDate);
  pickup.scheduledTimeSlot = scheduledTimeSlot.trim();
  pickup.requestStatus = "SCHEDULED";
  pickup.status = "SCHEDULED";
  await pickup.save();

  const label = pickup.requestNumber || pickup._id.toString();
  await notifySafely({
    recipientId: pickup.customerId,
    role: "customer",
    title: "Pickup Scheduled",
    message: `Request ${label} is scheduled for ${pickup.scheduledDate.toISOString().split("T")[0]} (${pickup.scheduledTimeSlot}).`,
    type: "REQUEST_SCHEDULED",
    relatedRequestId: pickup._id,
  });

  const populated = await populatePickupQuery(
    Pickup.findById(pickup._id)
  ).lean();
  const [enriched] = await attachAssignedOperatorNames([populated]);
  return enriched;
}

export async function collectPickup({
  id,
  items,
  actualWeight,
  collectionProofUrl = "",
  collectionNotes = "",
  user,
}) {
  assertValidObjectId(id, "pickup ID");
  await connectDB();

  const pickup = await Pickup.findById(id);
  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  assertAssignedOperator(pickup, user);

  if (pickup.requestStatus !== "SCHEDULED") {
    throw createHttpError(
      400,
      `Collection weights can only be recorded when status is SCHEDULED (current: ${pickup.requestStatus})`
    );
  }

  if ((!pickup.items || pickup.items.length === 0) && pickup.categoryId) {
    pickup.items.push({
      categoryId: pickup.categoryId,
      categoryName: pickup.categoryName || "Waste",
      savedPricePerKg: Number(pickup.savedPricePerKg || 0),
      estimatedWeight: Number(pickup.estimatedWeightKg || 0.1),
      processingStatus: "PENDING",
    });
  }

  if (!pickup.items || pickup.items.length === 0) {
    throw createHttpError(400, "Pickup request has no items to collect");
  }

  if (Array.isArray(items) && items.length > 0) {
    for (const input of items) {
      const target = pickup.items.find(
        (it) =>
          (input.itemId && String(it._id) === String(input.itemId)) ||
          (input.categoryId &&
            String(it.categoryId) === String(input.categoryId))
      );
      if (!target) {
        throw createHttpError(
          400,
          "One or more submitted items do not belong to this pickup request"
        );
      }
      target.actualWeight = Number(input.actualWeight);
    }
  } else if (actualWeight != null && pickup.items.length === 1) {
    pickup.items[0].actualWeight = Number(actualWeight);
  } else {
    throw createHttpError(
      400,
      "Please provide actualWeight for every item in this pickup request"
    );
  }

  for (const item of pickup.items) {
    if (
      item.actualWeight === null ||
      item.actualWeight === undefined ||
      !Number.isFinite(Number(item.actualWeight)) ||
      Number(item.actualWeight) <= 0
    ) {
      throw createHttpError(
        400,
        `Actual collected weight (> 0 kg) is required for ${item.categoryName}`
      );
    }
  }

  const finalFee = Number(
    pickup.items
      .reduce(
        (sum, item) =>
          sum + Number(item.actualWeight) * Number(item.savedPricePerKg),
        0
      )
      .toFixed(2)
  );

  pickup.collectionProofUrl = collectionProofUrl || "";
  pickup.collectionNotes = collectionNotes || "";
  pickup.collectedAt = new Date();
  pickup.finalFee = finalFee;
  // Transition COLLECTED -> AWAITING_PAYMENT atomically once backend finalFee is computed
  pickup.requestStatus = "AWAITING_PAYMENT";
  pickup.status = "AWAITING_PAYMENT";
  pickup.paymentStatus = "UNPAID";
  await pickup.save();

  const label = pickup.requestNumber || pickup._id.toString();
  await Promise.all([
    notifySafely({
      recipientId: pickup.customerId,
      role: "customer",
      title: "Collection Complete — Payment Ready",
      message: `Request ${label} was collected. Final fee: $${finalFee.toFixed(2)}. Please complete payment.`,
      type: "REQUEST_AWAITING_PAYMENT",
      relatedRequestId: pickup._id,
    }),
    notifyAdmins({
      title: "Pickup Collected & Invoiced",
      message: `Operator recorded actual weights for ${label}. Final fee: $${finalFee.toFixed(2)}.`,
      type: "REQUEST_AWAITING_PAYMENT",
      relatedRequestId: pickup._id,
    }),
  ]);

  const populated = await populatePickupQuery(
    Pickup.findById(pickup._id)
  ).lean();
  const [enriched] = await attachAssignedOperatorNames([populated]);
  return enriched;
}

export async function processRecycling({ id, items, user }) {
  assertValidObjectId(id, "pickup ID");
  await connectDB();

  const pickup = await Pickup.findById(id);
  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  assertAssignedOperator(pickup, user);

  if (pickup.requestStatus !== "PAID" || pickup.paymentStatus !== "PAID") {
    throw createHttpError(
      400,
      "Recycling sorting is only allowed on PAID pickup requests"
    );
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw createHttpError(
      400,
      "Please provide recycling breakdown data for at least one item"
    );
  }

  const centerIds = [
    ...new Set(items.map((i) => i.recyclingCenterId).filter(Boolean).map(String)),
  ];
  if (centerIds.length > 0) {
    const centers = await RecyclingCenter.find({
      _id: { $in: centerIds },
      isActive: true,
    }).lean();
    const validCenterIds = new Set(centers.map((c) => c._id.toString()));
    for (const cid of centerIds) {
      if (!validCenterIds.has(cid)) {
        throw createHttpError(
          400,
          "Selected recycling center is missing or inactive"
        );
      }
    }
  }

  for (const input of items) {
    const target =
      pickup.items.find(
        (it) =>
          (input.itemId && String(it._id) === String(input.itemId)) ||
          (input.categoryId &&
            String(it.categoryId) === String(input.categoryId))
      ) || (pickup.items.length === 1 && !input.itemId && !input.categoryId ? pickup.items[0] : null);

    if (!target) {
      throw createHttpError(
        400,
        "One or more recycling items do not match this pickup request"
      );
    }

    const actual = Number(target.actualWeight);
    const recyclable = Number(input.recyclableWeight);
    const nonRecyclable = Number(input.nonRecyclableWeight);

    if (
      !Number.isFinite(actual) ||
      actual <= 0 ||
      recyclable < 0 ||
      nonRecyclable < 0
    ) {
      throw createHttpError(
        400,
        `Invalid weights for ${target.categoryName}`
      );
    }

    if (!weightsEqual(recyclable + nonRecyclable, actual)) {
      throw createHttpError(
        400,
        `For ${target.categoryName}, recyclableWeight (${recyclable}) + nonRecyclableWeight (${nonRecyclable}) must equal actualWeight (${actual})`
      );
    }

    target.recyclableWeight = recyclable;
    target.nonRecyclableWeight = nonRecyclable;
    if (input.recyclingCenterId) {
      target.recyclingCenterId = input.recyclingCenterId;
    }
    target.processingNotes = input.processingNotes || "";
    target.processingStatus = "PROCESSED";
  }

  await pickup.save();

  const populated = await populatePickupQuery(
    Pickup.findById(pickup._id)
  ).lean();
  const [enriched] = await attachAssignedOperatorNames([populated]);
  return enriched;
}

export async function completePickup({ id, user }) {
  assertValidObjectId(id, "pickup ID");
  await connectDB();

  const pickup = await Pickup.findById(id);
  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  assertAssignedOperator(pickup, user);

  if (pickup.requestStatus !== "PAID" || pickup.paymentStatus !== "PAID") {
    throw createHttpError(
      400,
      "Cannot mark request COMPLETED until payment is PAID"
    );
  }

  if (!pickup.items || pickup.items.length === 0) {
    throw createHttpError(
      400,
      "Cannot mark request COMPLETED without processed waste items"
    );
  }

  const unprocessed = pickup.items.find(
    (it) =>
      it.processingStatus !== "PROCESSED" ||
      !weightsEqual(
        Number(it.recyclableWeight || 0) + Number(it.nonRecyclableWeight || 0),
        Number(it.actualWeight || 0)
      )
  );

  if (unprocessed) {
    throw createHttpError(
      400,
      `All items must be PROCESSED with valid recyclable/non-recyclable splits before completion (pending: ${unprocessed.categoryName})`
    );
  }

  pickup.requestStatus = "COMPLETED";
  pickup.status = "COMPLETED";
  pickup.completedAt = new Date();
  await pickup.save();

  const label = pickup.requestNumber || pickup._id.toString();
  await Promise.all([
    notifySafely({
      recipientId: pickup.customerId,
      role: "customer",
      title: "Recycling Completed",
      message: `Your pickup request ${label} has been sorted, processed, and marked COMPLETED.`,
      type: "REQUEST_COMPLETED",
      relatedRequestId: pickup._id,
    }),
    notifyAdmins({
      title: "Request Completed",
      message: `Operator completed sorting and processing for ${label}.`,
      type: "REQUEST_COMPLETED",
      relatedRequestId: pickup._id,
    }),
  ]);

  const populated = await populatePickupQuery(
    Pickup.findById(pickup._id)
  ).lean();
  const [enriched] = await attachAssignedOperatorNames([populated]);
  return enriched;
}

export async function updatePickupStatus({ id, status, user, payload = {} }) {
  if (status === "CANCELLED") {
    return cancelMyPickup({
      id,
      user,
      reason: payload.cancellationReason || "",
    });
  }
  if (status === "COMPLETED") {
    return completePickup({ id, user });
  }
  if (status === "REJECTED") {
    if (!payload.rejectionReason?.trim()) {
      throw createHttpError(400, "A rejectionReason is required");
    }
    return rejectPickup({ id, rejectionReason: payload.rejectionReason });
  }
  if (status === "SCHEDULED") {
    if (!payload.scheduledDate || !payload.scheduledTimeSlot) {
      throw createHttpError(
        400,
        "scheduledDate and scheduledTimeSlot are required; use PATCH /api/pickups/:id/schedule"
      );
    }
    return schedulePickup({
      id,
      scheduledDate: payload.scheduledDate,
      scheduledTimeSlot: payload.scheduledTimeSlot,
      user,
    });
  }

  throw createHttpError(
    400,
    `Use the dedicated workflow endpoint for transitioning to ${status}`
  );
}

export async function getPickupOverviewStats() {
  await connectDB();

  const [
    statusAgg,
    revenueAgg,
    totalUsers,
    totalCategories,
    totalAreas,
    totalCenters,
  ] = await Promise.all([
    Pickup.aggregate([
      {
        $group: {
          _id: { $ifNull: ["$requestStatus", "$status"] },
          count: { $sum: 1 },
        },
      },
    ]),
    Pickup.aggregate([
      { $match: { paymentStatus: "PAID" } },
      {
        $group: {
          _id: null,
          totalPaidRevenue: {
            $sum: { $ifNull: ["$finalFee", "$estimatedAmount"] },
          },
        },
      },
    ]),
    mongoose.connection.db.collection("user").countDocuments(),
    WasteCategory.countDocuments({ isActive: true }),
    ServiceArea.countDocuments({ isActive: true }),
    RecyclingCenter.countDocuments({ isActive: true }),
  ]);

  const countsByStatus = Object.fromEntries(
    REQUEST_STATUSES.map((status) => [status, 0])
  );

  for (const row of statusAgg) {
    if (row?._id && Object.hasOwn(countsByStatus, row._id)) {
      countsByStatus[row._id] = row.count;
    }
  }

  const totalPickups = Object.values(countsByStatus).reduce(
    (sum, n) => sum + n,
    0
  );
  const activePickups =
    countsByStatus.APPROVED +
    countsByStatus.SCHEDULED +
    countsByStatus.COLLECTED +
    countsByStatus.AWAITING_PAYMENT +
    countsByStatus.PAID;

  return {
    totalPickups,
    activePickups,
    completedPickups: countsByStatus.COMPLETED,
    totalPaidRevenue: Number(
      (revenueAgg[0]?.totalPaidRevenue || 0).toFixed(2)
    ),
    countsByStatus,
    totalUsers,
    totalCategories,
    totalAreas,
    totalCenters,
  };
}
