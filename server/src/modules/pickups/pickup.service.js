import mongoose from "mongoose";
import connectDB from "../../config/db.js";
import WasteCategory from "../categories/category.model.js";
import ServiceArea from "../areas/area.model.js";
import RecyclingCenter from "../recyclingCenters/recyclingCenter.model.js";
import { findUserById, findUsersByIds } from "../users/user.service.js";
import Pickup from "./pickup.model.js";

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

function populatePickupQuery(query) {
  return query
    .populate("categoryId", "name slug pricePerKg imageUrl")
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

export async function createPickup({ user, payload }) {
  await connectDB();

  const category = await WasteCategory.findOne({
    _id: payload.categoryId,
    isActive: true,
  }).lean();

  if (!category) {
    throw createHttpError(400, "Selected waste category is missing or inactive");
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

  const estimatedAmount = Number(
    (Number(category.pricePerKg) * Number(payload.estimatedWeightKg)).toFixed(2)
  );

  const created = await Pickup.create({
    customerId: user.id,
    customerEmail: user.email,
    customerName: user.name || user.email,
    categoryId: category._id,
    categoryName: category.name,
    savedPricePerKg: Number(category.pricePerKg),
    areaId: area._id,
    centerId,
    estimatedWeightKg: Number(payload.estimatedWeightKg),
    estimatedAmount,
    pickupDate: new Date(payload.pickupDate),
    timeSlot: payload.timeSlot,
    address: payload.address,
    notes: payload.notes || "",
    status: "pending",
    paymentStatus: "unpaid",
  });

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
    filter.status = status;
  }
  if (areaId) {
    assertValidObjectId(areaId, "areaId");
    filter.areaId = areaId;
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [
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

  const isOwner = pickup.customerId === user.id;
  const isStaff = user.role === "admin" || user.role === "operator";
  if (!isOwner && !isStaff) {
    throw createHttpError(403, "Forbidden: you do not have access to this pickup");
  }

  return pickup;
}

export async function cancelMyPickup({ id, user }) {
  assertValidObjectId(id, "pickup ID");
  await connectDB();

  const pickup = await Pickup.findById(id);
  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  if (pickup.customerId !== user.id) {
    throw createHttpError(
      403,
      "Forbidden: only the requesting customer can cancel this pickup"
    );
  }

  if (pickup.status !== "pending" || pickup.paymentStatus === "paid") {
    throw createHttpError(
      400,
      "Only pending, unpaid pickup requests can be cancelled"
    );
  }

  pickup.status = "cancelled";
  await pickup.save();

  return populatePickupQuery(Pickup.findById(pickup._id)).lean();
}

export async function updatePickupStatus({ id, status, user }) {
  assertValidObjectId(id, "pickup ID");
  await connectDB();

  const pickup = await Pickup.findById(id);
  if (!pickup) {
    throw createHttpError(404, "Pickup request not found");
  }

  if (
    user.role === "operator" &&
    String(pickup.assignedOperatorId || "") !== String(user.id)
  ) {
    throw createHttpError(
      403,
      "Forbidden: you can only update pickups assigned to you"
    );
  }

  pickup.status = status;
  await pickup.save();

  const populated = await populatePickupQuery(
    Pickup.findById(pickup._id)
  ).lean();
  const [enriched] = await attachAssignedOperatorNames([populated]);
  return enriched;
}

export async function assignPickupOperator({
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

  if (pickup.status === "completed" || pickup.status === "cancelled") {
    throw createHttpError(
      400,
      `Cannot assign an operator to a ${pickup.status} pickup`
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

  pickup.assignedOperatorId = operator.id;
  pickup.status = "assigned";
  await pickup.save();

  const populated = await populatePickupQuery(
    Pickup.findById(pickup._id)
  ).lean();
  return {
    ...populated,
    assignedOperatorName: operator.name || operator.email,
  };
}

export async function getPickupOverviewStats() {
  await connectDB();

  const [statusAgg, revenueAgg, totalUsers, totalCategories, totalAreas, totalCenters] =
    await Promise.all([
      Pickup.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),
      Pickup.aggregate([
        { $match: { paymentStatus: "paid" } },
        {
          $group: {
            _id: null,
            totalPaidRevenue: { $sum: "$estimatedAmount" },
          },
        },
      ]),
      mongoose.connection.db.collection("user").countDocuments(),
      WasteCategory.countDocuments({ isActive: true }),
      ServiceArea.countDocuments({ isActive: true }),
      RecyclingCenter.countDocuments({ isActive: true }),
    ]);

  const countsByStatus = {
    pending: 0,
    confirmed: 0,
    assigned: 0,
    in_progress: 0,
    completed: 0,
    cancelled: 0,
  };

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
    countsByStatus.confirmed +
    countsByStatus.assigned +
    countsByStatus.in_progress;

  return {
    totalPickups,
    activePickups,
    completedPickups: countsByStatus.completed,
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
