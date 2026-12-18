import mongoose from "mongoose";
import { z } from "zod";
import {
  createCheckoutSession,
  listMyTransactions,
  verifyCheckoutSession,
} from "./payment.service.js";

const createCheckoutSchema = z.object({
  pickupId: z
    .string()
    .trim()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: "Invalid pickupId",
    }),
});

export async function createCheckoutSessionHandler(req, res, next) {
  try {
    const parsed = createCheckoutSchema.parse(req.body);
    const result = await createCheckoutSession({
      pickupId: parsed.pickupId,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      url: result.url,
      sessionId: result.sessionId,
    });
  } catch (error) {
    return next(error);
  }
}

export async function verifySessionHandler(req, res, next) {
  try {
    const sessionId =
      typeof req.query.sessionId === "string" ? req.query.sessionId.trim() : "";

    const result = await verifyCheckoutSession({
      sessionId,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyTransactionsHandler(req, res, next) {
  try {
    const transactions = await listMyTransactions(req.user.id);
    return res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
    });
  } catch (error) {
    return next(error);
  }
}
