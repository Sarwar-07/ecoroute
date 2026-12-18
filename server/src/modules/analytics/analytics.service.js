import mongoose from "mongoose";
import connectDB from "../../config/db.js";
import Pickup, { REQUEST_STATUSES } from "../pickups/pickup.model.js";
import WasteCategory from "../categories/category.model.js";
import ServiceArea from "../areas/area.model.js";
import RecyclingCenter from "../recyclingCenters/recyclingCenter.model.js";

function round2(value) {
  return Number((Number(value) || 0).toFixed(2));
}

function buildStatusCounts(statusRows = []) {
  const countsByStatus = Object.fromEntries(
    REQUEST_STATUSES.map((status) => [status, 0])
  );
  for (const row of statusRows) {
    if (row?._id && Object.hasOwn(countsByStatus, row._id)) {
      countsByStatus[row._id] = row.count;
    }
  }
  return countsByStatus;
}

function buildStatusDistribution(countsByStatus) {
  return REQUEST_STATUSES.map((status) => ({
    status,
    label: status
      .toLowerCase()
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" "),
    count: countsByStatus[status] || 0,
  }));
}

function formatMonthLabel(monthKey) {
  if (!monthKey || typeof monthKey !== "string") return "";
  const [year, month] = monthKey.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return monthKey;
  return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}

export async function getAdminAnalytics() {
  await connectDB();

  const usersCollection = mongoose.connection.db.collection("user");

  const [
    roleAgg,
    statusAgg,
    revenueTotalAgg,
    wasteTotalsAgg,
    wasteByCategoryAgg,
    monthlyRequestsAgg,
    monthlyRevenueAgg,
    areaWiseAgg,
    centerPerfAgg,
    totalCategories,
    totalAreas,
    totalCenters,
  ] = await Promise.all([
    usersCollection
      .aggregate([
        {
          $group: {
            _id: { $ifNull: ["$role", "customer"] },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),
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
    Pickup.aggregate([
      { $unwind: { path: "$items", preserveNullAndEmptyArrays: false } },
      {
        $group: {
          _id: null,
          totalWasteCollected: {
            $sum: { $ifNull: ["$items.actualWeight", 0] },
          },
          totalRecycledWaste: {
            $sum: { $ifNull: ["$items.recyclableWeight", 0] },
          },
          totalNonRecycledWaste: {
            $sum: { $ifNull: ["$items.nonRecyclableWeight", 0] },
          },
        },
      },
    ]),
    Pickup.aggregate([
      { $unwind: { path: "$items", preserveNullAndEmptyArrays: false } },
      {
        $group: {
          _id: { $ifNull: ["$items.categoryName", "Other"] },
          collectedWeight: {
            $sum: { $ifNull: ["$items.actualWeight", 0] },
          },
          estimatedWeight: {
            $sum: { $ifNull: ["$items.estimatedWeight", 0] },
          },
          recyclableWeight: {
            $sum: { $ifNull: ["$items.recyclableWeight", 0] },
          },
          nonRecyclableWeight: {
            $sum: { $ifNull: ["$items.nonRecyclableWeight", 0] },
          },
          itemCount: { $sum: 1 },
        },
      },
      { $sort: { collectedWeight: -1, estimatedWeight: -1 } },
    ]),
    Pickup.aggregate([
      {
        $project: {
          month: {
            $dateToString: { format: "%Y-%m", date: "$createdAt" },
          },
          collectedWeight: {
            $sum: {
              $map: {
                input: { $ifNull: ["$items", []] },
                as: "it",
                in: { $ifNull: ["$$it.actualWeight", 0] },
              },
            },
          },
          recycledWeight: {
            $sum: {
              $map: {
                input: { $ifNull: ["$items", []] },
                as: "it",
                in: { $ifNull: ["$$it.recyclableWeight", 0] },
              },
            },
          },
        },
      },
      {
        $group: {
          _id: "$month",
          requests: { $sum: 1 },
          collectedWeight: { $sum: "$collectedWeight" },
          recycledWeight: { $sum: "$recycledWeight" },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Pickup.aggregate([
      { $match: { paymentStatus: "PAID" } },
      {
        $project: {
          month: {
            $dateToString: {
              format: "%Y-%m",
              date: { $ifNull: ["$paidAt", "$updatedAt", "$createdAt"] },
            },
          },
          amount: { $ifNull: ["$finalFee", "$estimatedAmount"] },
        },
      },
      {
        $group: {
          _id: "$month",
          revenue: { $sum: "$amount" },
          paidRequests: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Pickup.aggregate([
      {
        $lookup: {
          from: "serviceAreas",
          localField: "areaId",
          foreignField: "_id",
          as: "area",
        },
      },
      {
        $unwind: { path: "$area", preserveNullAndEmptyArrays: true },
      },
      {
        $project: {
          areaName: { $ifNull: ["$area.name", "Unassigned Area"] },
          collectedWeight: {
            $sum: {
              $map: {
                input: { $ifNull: ["$items", []] },
                as: "it",
                in: { $ifNull: ["$$it.actualWeight", 0] },
              },
            },
          },
        },
      },
      {
        $group: {
          _id: "$areaName",
          requests: { $sum: 1 },
          collectedWeight: { $sum: "$collectedWeight" },
        },
      },
      { $sort: { collectedWeight: -1, requests: -1 } },
    ]),
    Pickup.aggregate([
      { $unwind: { path: "$items", preserveNullAndEmptyArrays: false } },
      { $match: { "items.recyclingCenterId": { $ne: null } } },
      {
        $lookup: {
          from: "recyclingCenters",
          localField: "items.recyclingCenterId",
          foreignField: "_id",
          as: "center",
        },
      },
      {
        $unwind: { path: "$center", preserveNullAndEmptyArrays: true },
      },
      {
        $group: {
          _id: { $ifNull: ["$center.name", "Recycling Center"] },
          recyclableWeight: {
            $sum: { $ifNull: ["$items.recyclableWeight", 0] },
          },
          nonRecyclableWeight: {
            $sum: { $ifNull: ["$items.nonRecyclableWeight", 0] },
          },
          processedItems: { $sum: 1 },
        },
      },
      { $sort: { recyclableWeight: -1, processedItems: -1 } },
    ]),
    WasteCategory.countDocuments({ isActive: true }),
    ServiceArea.countDocuments({ isActive: true }),
    RecyclingCenter.countDocuments({ isActive: true }),
  ]);

  const roleCounts = { customer: 0, operator: 0, admin: 0 };
  for (const row of roleAgg) {
    if (row?._id && Object.hasOwn(roleCounts, row._id)) {
      roleCounts[row._id] = row.count;
    }
  }
  const totalUsers = roleCounts.customer + roleCounts.operator + roleCounts.admin;

  const countsByStatus = buildStatusCounts(statusAgg);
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

  const totalWasteCollected = round2(wasteTotalsAgg[0]?.totalWasteCollected);
  const totalRecycledWaste = round2(wasteTotalsAgg[0]?.totalRecycledWaste);
  const totalNonRecycledWaste = round2(
    wasteTotalsAgg[0]?.totalNonRecycledWaste
  );

  const recyclableVsNonRecyclable = [
    { name: "Recyclable", weight: totalRecycledWaste },
    { name: "Non-Recyclable", weight: totalNonRecycledWaste },
  ];

  const monthlyRequests = monthlyRequestsAgg.map((row) => ({
    month: row._id,
    label: formatMonthLabel(row._id),
    requests: row.requests,
    collectedWeight: round2(row.collectedWeight),
    recycledWeight: round2(row.recycledWeight),
  }));

  const monthlyWasteCollection = monthlyRequests.map((row) => ({
    month: row.month,
    label: row.label,
    collectedWeight: row.collectedWeight,
    recycledWeight: row.recycledWeight,
  }));

  const monthlyRevenue = monthlyRevenueAgg.map((row) => ({
    month: row._id,
    label: formatMonthLabel(row._id),
    revenue: round2(row.revenue),
    paidRequests: row.paidRequests,
  }));

  const wasteByCategory = wasteByCategoryAgg.map((row) => ({
    category: row._id,
    collectedWeight: round2(row.collectedWeight),
    estimatedWeight: round2(row.estimatedWeight),
    recyclableWeight: round2(row.recyclableWeight),
    nonRecyclableWeight: round2(row.nonRecyclableWeight),
    itemCount: row.itemCount,
  }));

  const areaWiseCollection = areaWiseAgg.map((row) => ({
    area: row._id,
    requests: row.requests,
    collectedWeight: round2(row.collectedWeight),
  }));

  const recyclingCenterPerformance = centerPerfAgg.map((row) => ({
    center: row._id,
    recyclableWeight: round2(row.recyclableWeight),
    nonRecyclableWeight: round2(row.nonRecyclableWeight),
    totalProcessedWeight: round2(row.recyclableWeight + row.nonRecyclableWeight),
    processedItems: row.processedItems,
  }));

  return {
    totalCustomers: roleCounts.customer,
    totalOperators: roleCounts.operator,
    totalUsers,
    totalPickups,
    activePickups,
    pendingRequests: countsByStatus.REQUESTED,
    scheduledPickups: countsByStatus.SCHEDULED,
    completedPickups: countsByStatus.COMPLETED,
    totalWasteCollected,
    totalRecycledWaste,
    totalNonRecycledWaste,
    totalPaidRevenue: round2(revenueTotalAgg[0]?.totalPaidRevenue),
    totalCategories,
    totalAreas,
    totalCenters,
    countsByStatus,
    statusDistribution: buildStatusDistribution(countsByStatus),
    wasteByCategory,
    recyclableVsNonRecyclable,
    monthlyRequests,
    monthlyWasteCollection,
    monthlyRevenue,
    areaWiseCollection,
    recyclingCenterPerformance,
  };
}

export async function getOperatorAnalytics(operatorId) {
  await connectDB();

  const matchStage = { assignedOperatorId: String(operatorId) };

  const [statusAgg, wasteTotalsAgg, wasteByCategoryAgg, monthlyAgg] =
    await Promise.all([
      Pickup.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: { $ifNull: ["$requestStatus", "$status"] },
            count: { $sum: 1 },
          },
        },
      ]),
      Pickup.aggregate([
        { $match: matchStage },
        { $unwind: { path: "$items", preserveNullAndEmptyArrays: false } },
        {
          $group: {
            _id: null,
            totalCollectedWeight: {
              $sum: { $ifNull: ["$items.actualWeight", 0] },
            },
            totalRecycledWeight: {
              $sum: { $ifNull: ["$items.recyclableWeight", 0] },
            },
            totalNonRecycledWeight: {
              $sum: { $ifNull: ["$items.nonRecyclableWeight", 0] },
            },
          },
        },
      ]),
      Pickup.aggregate([
        { $match: matchStage },
        { $unwind: { path: "$items", preserveNullAndEmptyArrays: false } },
        {
          $group: {
            _id: { $ifNull: ["$items.categoryName", "Other"] },
            collectedWeight: {
              $sum: { $ifNull: ["$items.actualWeight", 0] },
            },
            estimatedWeight: {
              $sum: { $ifNull: ["$items.estimatedWeight", 0] },
            },
            recyclableWeight: {
              $sum: { $ifNull: ["$items.recyclableWeight", 0] },
            },
            itemCount: { $sum: 1 },
          },
        },
        { $sort: { collectedWeight: -1, estimatedWeight: -1 } },
      ]),
      Pickup.aggregate([
        { $match: matchStage },
        {
          $project: {
            month: {
              $dateToString: { format: "%Y-%m", date: "$createdAt" },
            },
            collectedWeight: {
              $sum: {
                $map: {
                  input: { $ifNull: ["$items", []] },
                  as: "it",
                  in: { $ifNull: ["$$it.actualWeight", 0] },
                },
              },
            },
          },
        },
        {
          $group: {
            _id: "$month",
            requests: { $sum: 1 },
            collectedWeight: { $sum: "$collectedWeight" },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 12 },
      ]),
    ]);

  const countsByStatus = buildStatusCounts(statusAgg);
  const totalAssigned = Object.values(countsByStatus).reduce(
    (sum, n) => sum + n,
    0
  );

  return {
    summary: {
      totalAssigned,
      approved: countsByStatus.APPROVED,
      scheduled: countsByStatus.SCHEDULED,
      collected:
        countsByStatus.COLLECTED +
        countsByStatus.AWAITING_PAYMENT +
        countsByStatus.PAID +
        countsByStatus.COMPLETED,
      awaitingPayment: countsByStatus.AWAITING_PAYMENT,
      paid: countsByStatus.PAID,
      completed: countsByStatus.COMPLETED,
      totalCollectedWeight: round2(wasteTotalsAgg[0]?.totalCollectedWeight),
      totalRecycledWeight: round2(wasteTotalsAgg[0]?.totalRecycledWeight),
      totalNonRecycledWeight: round2(wasteTotalsAgg[0]?.totalNonRecycledWeight),
    },
    countsByStatus,
    statusDistribution: buildStatusDistribution(countsByStatus).filter(
      (item) => item.count > 0 || ["APPROVED", "SCHEDULED", "AWAITING_PAYMENT", "PAID", "COMPLETED"].includes(item.status)
    ),
    wasteByCategory: wasteByCategoryAgg.map((row) => ({
      category: row._id,
      collectedWeight: round2(row.collectedWeight),
      estimatedWeight: round2(row.estimatedWeight),
      recyclableWeight: round2(row.recyclableWeight),
      itemCount: row.itemCount,
    })),
    monthlyCollection: monthlyAgg.map((row) => ({
      month: row._id,
      label: formatMonthLabel(row._id),
      requests: row.requests,
      collectedWeight: round2(row.collectedWeight),
    })),
  };
}
