import { z } from "zod";
import {
  listUsers,
  updateMyProfile,
  updateUserRole,
  updateUserStatus,
} from "./user.service.js";

const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(80, "Full name cannot exceed 80 characters")
      .optional(),
    phone: z
      .string()
      .trim()
      .refine(
        (val) => val === "" || /^[+\d\s()-]{7,24}$/.test(val),
        "Please enter a valid phone number"
      )
      .optional(),
    image: z
      .string()
      .trim()
      .refine(
        (val) => val === "" || /^https?:\/\/.+/i.test(val),
        "Please enter a valid image URL"
      )
      .optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.phone !== undefined ||
      data.image !== undefined,
    { message: "At least one profile field must be provided" }
  );

const roleFilterSchema = z.enum(["admin", "operator", "customer"]);

const updateRoleSchema = z.object({
  role: roleFilterSchema,
});

const updateStatusSchema = z.object({
  isActive: z.boolean(),
});

export function getMeHandler(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
}

export async function updateMeHandler(req, res, next) {
  try {
    const parsed = updateProfileSchema.parse(req.body);
    const user = await updateMyProfile(req.user.id, parsed);
    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getUsersHandler(req, res, next) {
  try {
    const rawRole = typeof req.query.role === "string" ? req.query.role.trim() : "";
    const role = rawRole ? roleFilterSchema.parse(rawRole) : "";
    const search = typeof req.query.search === "string" ? req.query.search : "";
    const activeOnly = req.query.activeOnly === "true";

    const users = await listUsers({ role, search, activeOnly });
    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateUserRoleHandler(req, res, next) {
  try {
    const parsed = updateRoleSchema.parse(req.body);
    const user = await updateUserRole({
      targetId: req.params.id,
      role: parsed.role,
      actorId: req.user.id,
    });
    return res.status(200).json({
      success: true,
      message: "User role updated",
      user,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateUserStatusHandler(req, res, next) {
  try {
    const parsed = updateStatusSchema.parse(req.body);
    const user = await updateUserStatus({
      targetId: req.params.id,
      isActive: parsed.isActive,
      actorId: req.user.id,
    });
    return res.status(200).json({
      success: true,
      message: parsed.isActive ? "User activated" : "User deactivated",
      user,
    });
  } catch (error) {
    return next(error);
  }
}
