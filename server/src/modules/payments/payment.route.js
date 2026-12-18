import { Router } from "express";
import verifyJWT from "../../middlewares/verifyJWT.js";
import {
  createCheckoutSessionHandler,
  verifySessionHandler,
} from "./payment.controller.js";

const router = Router();

router.post(
  "/create-checkout-session",
  verifyJWT,
  createCheckoutSessionHandler
);
router.get("/verify-session", verifyJWT, verifySessionHandler);

export default router;
