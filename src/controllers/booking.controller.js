import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import Turf from "../models/Turf.js";
import AppError from "../utils/AppError.js";
import { expireCheckout, refundPayment } from "../utils/stripe.js";
import { hasStarted, isGameOver } from "../utils/time.js";
import { newestGameFirst, withPaymentStatus } from "../utils/bookingHelpers.js";

// Sets a booking to cancelled. If it was paid, the money goes back first.
// If it was not paid yet, its Stripe page is closed so it can't be paid later.
export async function cancelAndRefund(booking) {
  if (booking.status === "pending") await expireCheckout(booking.stripeSessionId);
  const payment = await Payment.findOne({ bookingId: booking._id, status: "succeeded" });
  if (payment) {
    await refundPayment(payment); // Stripe refund first: if it fails, nothing changes
    payment.status = "refunded";
    await payment.save();
  }
  booking.status = "cancelled";
  await booking.save();
}

// ---------- Customer ----------

// GET /api/bookings/my  (the user id comes from the token, not from the browser)
export async function getMyBookings(req, res) {
  const bookings = await Booking.find({ customerId: req.user._id }).sort(newestGameFirst);
  res.json({ bookings: await withPaymentStatus(bookings) });
}

// PATCH /api/bookings/:id/cancel
// Business rule: only your own booking, only while "pending" or "paid", and before the game starts.
// After the owner approves it, the player must talk to the owner.
export async function cancelBooking(req, res) {
  const booking = await Booking.findOne({ _id: req.params.id, customerId: req.user._id });
  if (!booking) throw new AppError(404, "Booking not found");
  if (!["pending", "paid"].includes(booking.status)) {
    throw new AppError(409, `This booking is ${booking.status}, so it can't be cancelled`);
  }
  if (hasStarted(booking)) throw new AppError(409, "This game has already started");

  await cancelAndRefund(booking);
  res.json({ booking });
}

// ---------- Owner ----------

// The status flow. An owner can only move a booking along these arrows:
//   paid -> approved      (accept the request)
//   paid -> cancelled     (reject it, the player gets a refund)
//   approved -> completed (the game is over)
const ownerActions = {
  paid: ["approved", "cancelled"],
  approved: ["completed"],
};

async function myTurfIds(ownerId) {
  return (await Turf.find({ ownerId }).select("_id")).map((t) => t._id);
}

// GET /api/bookings/owner  -> bookings made on my turfs
export async function getOwnerBookings(req, res) {
  const bookings = await Booking.find({ turfId: { $in: await myTurfIds(req.user._id) } }).sort(newestGameFirst);
  res.json({ bookings: await withPaymentStatus(bookings) });
}

// PATCH /api/bookings/:id/status  { status: "approved" | "completed" | "cancelled" }
export async function updateBookingStatus(req, res) {
  const next = req.body.status;
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError(404, "Booking not found");

  // Ownership check: the booking must be on one of this owner's turfs
  const turf = await Turf.findOne({ _id: booking.turfId, ownerId: req.user._id });
  if (!turf) throw new AppError(404, "Booking not found");

  const allowed = ownerActions[booking.status] ?? [];
  if (!allowed.includes(next)) throw new AppError(409, `Can't change a ${booking.status} booking to ${next}`);
  if (next === "completed" && !isGameOver(booking)) {
    throw new AppError(409, "You can mark it completed after the game is over");
  }

  if (next === "cancelled") {
    await cancelAndRefund(booking);
  } else {
    booking.status = next;
    await booking.save();
  }
  res.json({ booking });
}

// GET /api/bookings/owner/stats  -> numbers for the owner overview
export async function getOwnerStats(req, res) {
  const turfs = await Turf.find({ ownerId: req.user._id }).select("name");
  const bookings = await Booking.find({ turfId: { $in: turfs.map((t) => t._id) } }).select("turfId status");

  // Money only counts when the payment went through and was not refunded
  const paid = await Payment.find({ bookingId: { $in: bookings.map((b) => b._id) }, status: "succeeded" });
  const turfOfBooking = new Map(bookings.map((b) => [b._id.toString(), b.turfId.toString()]));
  const incomeOf = new Map();
  for (const p of paid) {
    const turfId = turfOfBooking.get(p.bookingId.toString());
    incomeOf.set(turfId, (incomeOf.get(turfId) ?? 0) + p.amount);
  }

  const incomeByTurf = turfs
    .map((t) => ({ name: t.name, income: incomeOf.get(t._id.toString()) ?? 0 }))
    .sort((a, b) => b.income - a.income);

  res.json({
    turfCount: turfs.length,
    totalBookings: bookings.filter((b) => b.status !== "cancelled").length,
    waitingApproval: bookings.filter((b) => b.status === "paid").length,
    income: incomeByTurf.reduce((sum, t) => sum + t.income, 0),
    incomeByTurf,
  });
}
