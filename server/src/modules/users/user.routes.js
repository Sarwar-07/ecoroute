import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import verifyJWT from "../../middlewares/verifyJWT.js";
import connectDB from "../../config/db.js";

const router = Router();

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name cannot exceed 80 characters"),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[+\d\s()-]{7,24}$/.test(val),
      "Please enter a valid phone number"
    ),
});

router.get("/me", verifyJWT, (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
});

router.patch("/me", verifyJWT, async (req, res, next) => {
  try {
    const parsed = updateProfileSchema.parse(req.body);
    await connectDB();

    const usersCollection = mongoose.connection.db.collection("user");
    const sub = String(req.user.id);
    const query = mongoose.Types.ObjectId.isValid(sub)
      ? {
          $or: [
            { _id: new mongoose.Types.ObjectId(sub) },
            { _id: sub },
            { id: sub },
          ],
        }
      : { $or: [{ _id: sub }, { id: sub }] };

    await usersCollection.updateOne(query, {
      $set: {
        name: parsed.name,
        phone: parsed.phone,
        updatedAt: new Date(),
      },
    });

    const updated = await usersCollection.findOne(query);
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: updated._id ? updated._id.toString() : String(updated.id),
        email: updated.email,
        name: updated.name || "",
        phone: updated.phone || "",
        role: updated.role || "customer",
        isActive: updated.isActive !== false,
      },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
