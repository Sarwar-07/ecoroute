import express from "express";
import cors from "cors";
import env from "./config/env.js";
import errorHandler from "./middlewares/errorHandler.js";
import userRoutes from "./modules/users/user.routes.js";
import uploadRoutes from "./modules/uploads/upload.route.js";
import categoryRoutes from "./modules/categories/category.route.js";
import areaRoutes from "./modules/areas/area.route.js";
import recyclingCenterRoutes from "./modules/recyclingCenters/recyclingCenter.route.js";
import pickupRoutes from "./modules/pickups/pickup.route.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || env.CLIENT_URL,
    credentials: true,
  })
);

// IMPORTANT (Stripe Payment Safety):
// Mount POST /api/webhooks/stripe with express.raw({ type: "application/json" })
// BEFORE express.json() so Stripe webhook signature verification receives the raw body.
// Example:
// app.post("/api/webhooks/stripe", express.raw({ type: "application/json" }), stripeWebhookController);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EcoRoute API is running",
    status: "ok",
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    service: "ecoroute-server",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/users", userRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/areas", areaRoutes);
app.use("/api/recycling-centers", recyclingCenterRoutes);
app.use("/api/pickups", pickupRoutes);

// 404 Not Found handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use(errorHandler);

export default app;
