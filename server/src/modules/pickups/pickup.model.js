import mongoose from "mongoose";

export const REQUEST_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "REJECTED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "CANCELLED",
];

export const PAYMENT_STATUSES = ["UNPAID", "PENDING", "PAID", "FAILED"];

export const PROCESSING_STATUSES = ["PENDING", "PROCESSED"];

const pickupItemSchema = new mongoose.Schema(
  {
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WasteCategory",
      required: true,
    },
    categoryName: {
      type: String,
      required: true,
      trim: true,
    },
    savedPricePerKg: {
      type: Number,
      required: true,
      min: 0,
    },
    estimatedWeight: {
      type: Number,
      required: true,
      min: 0.1,
    },
    actualWeight: {
      type: Number,
      default: null,
      min: 0,
    },
    recyclableWeight: {
      type: Number,
      default: null,
      min: 0,
    },
    nonRecyclableWeight: {
      type: Number,
      default: null,
      min: 0,
    },
    recyclingCenterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RecyclingCenter",
      default: null,
    },
    processingNotes: {
      type: String,
      default: "",
      trim: true,
    },
    processingStatus: {
      type: String,
      enum: PROCESSING_STATUSES,
      default: "PENDING",
    },
  },
  { _id: true }
);

const pickupSchema = new mongoose.Schema(
  {
    requestNumber: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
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
    // Multi-item waste breakdown
    items: {
      type: [pickupItemSchema],
      default: [],
    },
    // Legacy top-level fields preserved for backward compatibility
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WasteCategory",
      required: false,
      default: null,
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
    estimatedWeightKg: {
      type: Number,
      required: false,
      min: 0.1,
      default: 0.1,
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
    estimatedAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    finalFee: {
      type: Number,
      default: null,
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
    scheduledDate: {
      type: Date,
      default: null,
    },
    scheduledTimeSlot: {
      type: String,
      default: "",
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
    requestStatus: {
      type: String,
      enum: REQUEST_STATUSES,
      default: "REQUESTED",
      index: true,
    },
    // Mirrors requestStatus for backward compatibility with existing consumers
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: "REQUESTED",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "UNPAID",
      index: true,
    },
    assignedOperatorId: {
      type: String,
      default: null,
      index: true,
    },
    rejectionReason: {
      type: String,
      default: "",
      trim: true,
    },
    cancellationReason: {
      type: String,
      default: "",
      trim: true,
    },
    collectionProofUrl: {
      type: String,
      default: "",
      trim: true,
    },
    collectionNotes: {
      type: String,
      default: "",
      trim: true,
    },
    collectedAt: {
      type: Date,
      default: null,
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
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "pickups",
  }
);

pickupSchema.pre("validate", function syncRequestAndStatus() {
  if (this.requestStatus && this.status !== this.requestStatus) {
    this.status = this.requestStatus;
  } else if (!this.requestStatus && this.status) {
    this.requestStatus = this.status;
  }
});

const Pickup = mongoose.models.Pickup || mongoose.model("Pickup", pickupSchema);

export default Pickup;
