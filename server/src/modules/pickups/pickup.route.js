import { Router } from "express";
import verifyJWT from "../../middlewares/verifyJWT.js";
import { authorizeRoles } from "../../middlewares/authorizeRoles.js";
import {
  assignPickupHandler,
  cancelPickupHandler,
  createPickupHandler,
  getAllPickupsHandler,
  getAssignedPickupsHandler,
  getMyPickupsHandler,
  getOverviewStatsHandler,
  getPickupByIdHandler,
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
router.patch(
  "/:id/status",
  verifyJWT,
  authorizeRoles("admin", "operator"),
  updatePickupStatusHandler
);
router.patch(
  "/:id/assign",
  verifyJWT,
  authorizeRoles("admin"),
  assignPickupHandler
);

export default router;
