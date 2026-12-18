import mongoose from "mongoose";

const recyclingCenterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    areaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceArea",
      default: null,
    },
    contactPhone: {
      type: String,
      default: "",
      trim: true,
    },
    acceptedCategories: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "WasteCategory",
        },
      ],
      default: [],
    },
    capacityKgPerDay: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "recyclingCenters",
  }
);

const RecyclingCenter =
  mongoose.models.RecyclingCenter ||
  mongoose.model("RecyclingCenter", recyclingCenterSchema);

export default RecyclingCenter;
