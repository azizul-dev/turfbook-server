import Payment from "../models/Payment.js";

// Adds paymentStatus ("succeeded" | "refunded" | "unpaid") to each booking,
// for the booking history tables
export async function withPaymentStatus(bookings) {
  const payments = await Payment.find({ bookingId: { $in: bookings.map((b) => b._id) } }).select("bookingId status");
  const statusOf = new Map(payments.map((p) => [p.bookingId.toString(), p.status]));
  return bookings.map((b) => ({ ...b.toJSON(), paymentStatus: statusOf.get(b._id.toString()) ?? "unpaid" }));
}

// Newest game first
export const newestGameFirst = { date: -1, startHour: -1 };
