import mongoose from "mongoose";

const pickupSchema = new mongoose.Schema(
  {
    customerId: {
      type: String,
      required: true,
      index: true,
    },
    customerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WasteCategory",
      required: true,
    },
    categoryName: {
      type: String,
      default: "",
      trim: true,
    },
    savedPricePerKg: {
      type: Number,
      default: 0,
      min: 0,
    },
    areaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceArea",
      required: true,
    },
    centerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RecyclingCenter",
      default: null,
    },
    estimatedWeightKg: {
      type: Number,
      required: true,
      min: 0.1,
    },
    estimatedAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    pickupDate: {
      type: Date,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "assigned",
        "in_progress",
        "completed",
        "cancelled",
      ],
      default: "pending",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "refunded"],
      default: "unpaid",
      index: true,
    },
    assignedOperatorId: {
      type: String,
      default: null,
      index: true,
    },
    stripeSessionId: {
      type: String,
      default: null,
    },
    stripePaymentIntentId: {
      type: String,
      default: null,
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "pickups",
  }
);

const Pickup = mongoose.models.Pickup || mongoose.model("Pickup", pickupSchema);

export default Pickup;
