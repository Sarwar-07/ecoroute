import { Router } from "express";
import verifyJWT from "../../middlewares/verifyJWT.js";
import {
  authorizeRoles,
  requireAdminIfAll,
} from "../../middlewares/authorizeRoles.js";
import {
  createRecyclingCenterHandler,
  deleteRecyclingCenterHandler,
  getRecyclingCenters,
  updateRecyclingCenterHandler,
} from "./recyclingCenter.controller.js";

const router = Router();

router.get("/", requireAdminIfAll, getRecyclingCenters);
router.post(
  "/",
  verifyJWT,
  authorizeRoles("admin"),
  createRecyclingCenterHandler
);
router.patch(
  "/:id",
  verifyJWT,
  authorizeRoles("admin"),
  updateRecyclingCenterHandler
);
router.delete(
  "/:id",
  verifyJWT,
  authorizeRoles("admin"),
  deleteRecyclingCenterHandler
);

export default router;
