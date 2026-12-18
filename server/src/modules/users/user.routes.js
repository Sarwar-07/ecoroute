import { Router } from "express";
import verifyJWT from "../../middlewares/verifyJWT.js";
import { authorizeRoles } from "../../middlewares/authorizeRoles.js";
import {
  getMeHandler,
  getUsersHandler,
  updateMeHandler,
  updateUserRoleHandler,
  updateUserStatusHandler,
} from "./user.controller.js";

const router = Router();

router.get("/me", verifyJWT, getMeHandler);
router.patch("/me", verifyJWT, updateMeHandler);

router.get("/", verifyJWT, authorizeRoles("admin"), getUsersHandler);
router.patch(
  "/:id/role",
  verifyJWT,
  authorizeRoles("admin"),
  updateUserRoleHandler
);
router.patch(
  "/:id/status",
  verifyJWT,
  authorizeRoles("admin"),
  updateUserStatusHandler
);

export default router;
