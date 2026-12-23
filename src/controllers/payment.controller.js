import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import Turf from "../models/Turf.js";
import AppError from "../utils/AppError.js";
import { env } from "../config/env.js";
import { expireCheckout, getStripe, refundPayment } from "../utils/stripe.js";
import { nowInDhaka } from "../utils/time.js";

const HOLD_MINUTES = 30; // a slot is held this long while the player pays on Stripe

// POST /api/payments/checkout  { turfId, date, startHour }
// 1. Check the slot   2. Hold it with a "pending" booking   3. Create a Stripe Checkout page
export async function createCheckout(req, res) {
  const { turfId, date, startHour } = req.body;

  const turf = await Turf.findById(turfId);
  if (!turf) throw new AppError(404, "This turf does not exist.");
  if (startHour < turf.openHour || startHour >= turf.closeHour) throw new AppError(400, "The turf is closed at that time.");
  const { today, hour } = nowInDhaka();
  if (date < today || (date === today && startHour <= hour)) throw new AppError(400, "This time has already passed.");

  // A "pending" booking whose Stripe page has expired no longer holds the slot
  const expired = new Date(Date.now() - (HOLD_MINUTES + 1) * 60 * 1000);
  await Booking.updateMany(
    { turfId, date, startHour, status: "pending", createdAt: { $lt: expired } },
    { status: "cancelled" },
  );

  // One unpaid slot per player at a time, so nobody can hold many slots without paying.
  // Starting a new checkout closes the player's older unpaid ones.
  const unpaid = await Booking.find({ customerId: req.user._id, status: "pending" });
  for (const old of unpaid) {
    await expireCheckout(old.stripeSessionId);
    old.status = "cancelled";
    await old.save();
  }

  // Hold the slot. The unique index rejects it if someone else already has it.
  let booking;
  try {
    booking = await Booking.create({
      turfId,
      turfName: turf.name,
      customerId: req.user._id,
      customerName: req.user.name,
      date,
      startHour,
      amount: turf.pricePerHour, // the price comes from the database, never from the browser
    });
  } catch (error) {
    if (error.code === 11000) throw new AppError(409, "Sorry, someone has already booked this slot.");
    throw error;
  }

  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      customer_email: req.user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "bdt",
            unit_amount: booking.amount * 100, // Stripe counts in paisa
            product_data: { name: `${turf.name}: ${date}, ${startHour}:00 - ${startHour + 1}:00` },
          },
        },
      ],
      metadata: { bookingId: booking._id.toString() },
      expires_at: Math.floor(Date.now() / 1000) + HOLD_MINUTES * 60,
      success_url: `${env.clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      // "Back" on Stripe's page: the frontend frees the held slot right away (PATCH /bookings/:id/cancel)
      cancel_url: `${env.clientUrl}/payment/cancelled?booking=${booking._id}`,
    });
    booking.stripeSessionId = session.id;
    await booking.save();
    res.status(201).json({ url: session.url });
  } catch (error) {
    await booking.deleteOne(); // Stripe failed: free the slot again
    throw error;
  }
}

// POST /api/payments/verify  { sessionId }
// The success page calls this. We never trust the browser saying "I paid":
// the server asks Stripe directly whether this session was really paid.
export async function verifyPayment(req, res) {
  const booking = await Booking.findOne({ stripeSessionId: req.body.sessionId, customerId: req.user._id });
  if (!booking) throw new AppError(404, "Booking not found");

  // Already verified (e.g. the page was reloaded): return the saved result
  const existing = await Payment.findOne({ bookingId: booking._id });
  if (existing) return res.json({ booking, payment: existing });

  const session = await getStripe().checkout.sessions.retrieve(req.body.sessionId);
  const paidInFull =
    session.payment_status === "paid" &&
    session.metadata?.bookingId === booking._id.toString() &&
    session.amount_total === booking.amount * 100;
  if (!paidInFull) throw new AppError(402, "Payment was not completed");

  // Rare case: the booking was cancelled while the player was still paying. Give the money back.
  if (booking.status === "cancelled") {
    await refundPayment({ transactionId: session.payment_intent });
    throw new AppError(409, "This booking was cancelled, so the payment was refunded.");
  }

  if (booking.status === "pending") {
    booking.status = "paid";
    await booking.save();
  }

  let payment;
  try {
    payment = await Payment.create({
      bookingId: booking._id,
      customerId: req.user._id,
      customerName: booking.customerName,
      turfName: booking.turfName,
      amount: booking.amount,
      transactionId: session.payment_intent,
    });
  } catch (error) {
    // Two verify calls at the same moment: the unique index lets only one create the payment
    if (error.code !== 11000) throw error;
    payment = await Payment.findOne({ bookingId: booking._id });
  }
  res.json({ booking, payment });
}

// GET /api/payments/my
export async function getMyPayments(req, res) {
  const payments = await Payment.find({ customerId: req.user._id }).sort({ createdAt: -1 });
  res.json({ payments });
}
