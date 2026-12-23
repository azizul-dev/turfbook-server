import { z } from "zod";

export const checkoutSchema = z.object({
  turfId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid turf"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
  startHour: z.number().int().min(0).max(23),
});

export const verifyPaymentSchema = z.object({
  sessionId: z.string().startsWith("cs_", "Invalid payment session"),
});

export const statusSchema = z.object({
  status: z.enum(["approved", "completed", "cancelled"], "Choose a valid status"),
});

