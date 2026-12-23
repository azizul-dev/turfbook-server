import Stripe from "stripe";
import { env } from "../config/env.js";
import AppError from "./AppError.js";

let stripe = null;

// Created on first use, so the rest of the API works even before a Stripe key is added
export function getStripe() {
  if (!env.stripeSecretKey) throw new AppError(503, "Online payment is not set up yet");
  if (!stripe) stripe = new Stripe(env.stripeSecretKey);
  return stripe;
}

// Give the money back through Stripe. Seed (demo) payments have fake ids, so they skip Stripe.
export async function refundPayment(payment) {
  if (payment.transactionId.startsWith("pi_demo")) return;
  try {
    await getStripe().refunds.create({ payment_intent: payment.transactionId });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(502, "Stripe could not refund this payment. Please try again");
  }
}

// Close an unpaid Stripe Checkout page, so nobody can pay for a booking we cancelled
export async function expireCheckout(sessionId) {
  if (!sessionId || !env.stripeSecretKey) return;
  try {
    await getStripe().checkout.sessions.expire(sessionId);
  } catch {
    // already paid, expired or completed: nothing to close
  }
}
