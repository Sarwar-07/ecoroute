import express, { Router } from "express";
import env from "../../config/env.js";
import { getStripe } from "../../config/stripe.js";
import {
  markPickupPaidFromSession,
  markSessionFailed,
} from "./payment.service.js";

const router = Router();

router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const webhookSecret =
      process.env.STRIPE_WEBHOOK_SECRET || env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      return res.status(503).json({
        success: false,
        message:
          "Stripe webhook secret is not configured. Set STRIPE_WEBHOOK_SECRET in your deployment environment.",
      });
    }

    const signature = req.headers["stripe-signature"];
    if (!signature) {
      return res.status(400).json({
        success: false,
        message: "Missing stripe-signature header",
      });
    }

    let event;
    try {
      const stripeClient = getStripe();
      event = stripeClient.webhooks.constructEvent(
        req.body,
        signature,
        webhookSecret
      );
    } catch (error) {
      return res.status(error?.statusCode || 400).json({
        success: false,
        message: `Webhook signature verification failed: ${error.message}`,
      });
    }

    try {
      if (event.type === "checkout.session.completed") {
        await markPickupPaidFromSession(event.data.object);
      } else if (
        event.type === "checkout.session.expired" ||
        event.type === "checkout.session.async_payment_failed"
      ) {
        await markSessionFailed(event.data.object);
      }

      return res.status(200).json({ received: true });
    } catch (error) {
      console.error("Stripe webhook processing error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to process Stripe webhook event",
      });
    }
  }
);

export default router;
