import { Router } from "express";
import verifyJWT from "../../middlewares/verifyJWT.js";
import { authorizeRoles } from "../../middlewares/authorizeRoles.js";
import {
  getAdminAnalyticsHandler,
  getOperatorAnalyticsHandler,
} from "./analytics.controller.js";

const router = Router();

router.get(
  "/admin",
  verifyJWT,
  authorizeRoles("admin"),
  getAdminAnalyticsHandler
);
router.get(
  "/operator",
  verifyJWT,
  authorizeRoles("operator"),
  getOperatorAnalyticsHandler
);

export default router;
