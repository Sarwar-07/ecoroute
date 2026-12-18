import { Router } from "express";
import verifyJWT from "../../middlewares/verifyJWT.js";
import { authorizeRoles } from "../../middlewares/authorizeRoles.js";
import {
  approveAndAssignHandler,
  cancelPickupHandler,
  collectPickupHandler,
  completePickupHandler,
  createPickupHandler,
  getAllPickupsHandler,
  getAssignedPickupsHandler,
  getMyPickupsHandler,
  getOverviewStatsHandler,
  getPickupByIdHandler,
  processRecyclingHandler,
  rejectPickupHandler,
  schedulePickupHandler,
  updatePickupStatusHandler,
} from "./pickup.controller.js";

const router = Router();

router.get("/", verifyJWT, authorizeRoles("admin"), getAllPickupsHandler);
router.post("/", verifyJWT, createPickupHandler);
router.get("/my", verifyJWT, getMyPickupsHandler);
router.get(
  "/assigned",
  verifyJWT,
  authorizeRoles("operator", "admin"),
  getAssignedPickupsHandler
);
router.get(
  "/stats/overview",
  verifyJWT,
  authorizeRoles("admin"),
  getOverviewStatsHandler
);

router.get("/:id", verifyJWT, getPickupByIdHandler);
router.patch("/:id/cancel", verifyJWT, cancelPickupHandler);

// Admin review transitions
router.patch(
  "/:id/approve",
  verifyJWT,
  authorizeRoles("admin"),
  approveAndAssignHandler
);
router.patch(
  "/:id/assign",
  verifyJWT,
  authorizeRoles("admin"),
  approveAndAssignHandler
);
router.patch(
  "/:id/reject",
  verifyJWT,
  authorizeRoles("admin"),
  rejectPickupHandler
);

// Operator field & sorting transitions
router.patch(
  "/:id/schedule",
  verifyJWT,
  authorizeRoles("operator"),
  schedulePickupHandler
);
router.patch(
  "/:id/collect",
  verifyJWT,
  authorizeRoles("operator"),
  collectPickupHandler
);
router.patch(
  "/:id/recycle",
  verifyJWT,
  authorizeRoles("operator"),
  processRecyclingHandler
);
router.patch(
  "/:id/complete",
  verifyJWT,
  authorizeRoles("operator"),
  completePickupHandler
);

// Guarded legacy status endpoint
router.patch(
  "/:id/status",
  verifyJWT,
  authorizeRoles("admin", "operator"),
  updatePickupStatusHandler
);

export default router;
