import { Router } from "express";
import verifyJWT from "../../middlewares/verifyJWT.js";
import {
  authorizeRoles,
  requireAdminIfAll,
} from "../../middlewares/authorizeRoles.js";
import {
  createAreaHandler,
  deleteAreaHandler,
  getAreas,
  updateAreaHandler,
} from "./area.controller.js";

const router = Router();

router.get("/", requireAdminIfAll, getAreas);
router.post("/", verifyJWT, authorizeRoles("admin"), createAreaHandler);
router.patch("/:id", verifyJWT, authorizeRoles("admin"), updateAreaHandler);
router.delete("/:id", verifyJWT, authorizeRoles("admin"), deleteAreaHandler);

export default router;
