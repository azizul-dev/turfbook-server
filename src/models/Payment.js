import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    customerName: { type: String, required: true },
    turfName: { type: String, required: true },
    amount: { type: Number, required: true },
    transactionId: { type: String, required: true, unique: true }, // Stripe payment intent id (pi_...)
    status: { type: String, enum: ["succeeded", "refunded"], default: "succeeded" },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model("Payment", paymentSchema);
