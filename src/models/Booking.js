import mongoose from "mongoose";

// Statuses that hold a slot. A cancelled booking frees the slot again.
export const ACTIVE_STATUSES = ["pending", "paid", "approved", "completed"];

const bookingSchema = new mongoose.Schema(
  {
    turfId: { type: mongoose.Schema.Types.ObjectId, ref: "Turf", required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    // Copies of the names, so lists can show them without extra lookups
    turfName: { type: String, required: true },
    customerName: { type: String, required: true },
    date: { type: String, required: true }, // "2026-12-28"
    startHour: { type: Number, required: true }, // one booking = one hour, 18 = 6 PM to 7 PM
    amount: { type: Number, required: true },
    // pending -> paid -> approved -> completed, or cancelled
    status: { type: String, enum: [...ACTIVE_STATUSES, "cancelled"], default: "pending" },
    stripeSessionId: { type: String },
  },
  { timestamps: true, versionKey: false },
);

// NO DOUBLE BOOKING, enforced by the database itself:
// only one active booking may exist for the same turf + date + hour.
// Even if two people press "Pay" at the same second, MongoDB accepts only one.
bookingSchema.index(
  { turfId: 1, date: 1, startHour: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ACTIVE_STATUSES } } },
);

export default mongoose.model("Booking", bookingSchema);
