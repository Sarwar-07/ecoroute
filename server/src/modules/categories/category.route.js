import { Router } from "express";
import verifyJWT from "../../middlewares/verifyJWT.js";
import {
  authorizeRoles,
  requireAdminIfAll,
} from "../../middlewares/authorizeRoles.js";
import {
  createCategoryHandler,
  deleteCategoryHandler,
  getCategories,
  getCategoryById,
  updateCategoryHandler,
} from "./category.controller.js";

const router = Router();

router.get("/", requireAdminIfAll, getCategories);
router.get("/:id", getCategoryById);
router.post("/", verifyJWT, authorizeRoles("admin"), createCategoryHandler);
router.patch("/:id", verifyJWT, authorizeRoles("admin"), updateCategoryHandler);
router.delete(
  "/:id",
  verifyJWT,
  authorizeRoles("admin"),
  deleteCategoryHandler
);

export default router;
