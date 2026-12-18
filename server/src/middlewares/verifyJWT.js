import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import env from "../config/env.js";
import connectDB from "../config/db.js";

export const verifyJWT = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: missing Bearer token",
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: empty Bearer token",
      });
    }

    const jwtSecret = process.env.JWT_SECRET || env.JWT_SECRET;
    if (!jwtSecret) {
      return res.status(500).json({
        success: false,
        message: "Server JWT configuration missing",
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, jwtSecret);
    } catch {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: invalid or expired token",
      });
    }

    if (!decoded?.sub) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: invalid token payload",
      });
    }

    await connectDB();

    const usersCollection = mongoose.connection.db.collection("user");
    const sub = String(decoded.sub);
    const query = mongoose.Types.ObjectId.isValid(sub)
      ? {
          $or: [
            { _id: new mongoose.Types.ObjectId(sub) },
            { _id: sub },
            { id: sub },
          ],
        }
      : { $or: [{ _id: sub }, { id: sub }] };

    const user = await usersCollection.findOne(query);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: user not found",
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: account is deactivated",
      });
    }

    req.user = {
      id: user._id ? user._id.toString() : String(user.id),
      email: user.email,
      name: user.name || "",
      phone: user.phone || "",
      image: user.image || "",
      role: user.role || "customer",
      isActive: user.isActive !== false,
    };

    return next();
  } catch (error) {
    return next(error);
  }
};

export default verifyJWT;
