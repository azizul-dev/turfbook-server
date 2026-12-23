import mongoose from "mongoose";

const turfSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: ["Football", "Cricket", "Badminton"], required: true },
    area: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    pricePerHour: { type: Number, required: true, min: 500 },
    openHour: { type: Number, required: true }, // 24-hour clock, 6 = 6 AM
    closeHour: { type: Number, required: true }, // 23 = 11 PM
    image: { type: String, required: true },
    description: { type: String, required: true },
    facilities: [String],
    rating: { type: Number, default: 0 },
    // Who owns this turf. Used for the ownership check on edit and delete.
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  // collection: Mongoose would turn "Turf" into "turves", so we name the collection ourselves
  { timestamps: true, versionKey: false, collection: "turfs" },
);

// Indexes make the Find Turfs filters and sorting fast
turfSchema.index({ category: 1, area: 1 });
turfSchema.index({ pricePerHour: 1 });
turfSchema.index({ rating: -1 });

export default mongoose.model("Turf", turfSchema);
