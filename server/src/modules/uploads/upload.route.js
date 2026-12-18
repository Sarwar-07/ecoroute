import { Router } from "express";
import verifyJWT from "../../middlewares/verifyJWT.js";
import { authorizeRoles } from "../../middlewares/authorizeRoles.js";
import upload from "../../middlewares/upload.js";
import { uploadImage } from "./upload.controller.js";

const router = Router();

router.post(
  "/image",
  verifyJWT,
  authorizeRoles("admin", "operator"),
  upload.single("image"),
  uploadImage
);

export default router;
