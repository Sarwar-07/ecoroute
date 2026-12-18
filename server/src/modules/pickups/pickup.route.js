import { Router } from "express";
import verifyJWT from "../../middlewares/verifyJWT.js";
import {
  cancelPickupHandler,
  createPickupHandler,
  getMyPickupsHandler,
  getPickupByIdHandler,
} from "./pickup.controller.js";

const router = Router();

router.post("/", verifyJWT, createPickupHandler);
router.get("/my", verifyJWT, getMyPickupsHandler);
router.get("/:id", verifyJWT, getPickupByIdHandler);
router.patch("/:id/cancel", verifyJWT, cancelPickupHandler);

export default router;
