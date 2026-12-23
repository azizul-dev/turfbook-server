// Same rules as the frontend forms (turfbook-client/src/lib/validations.ts)
import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(50),
  email: z.email("Enter a valid email"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(72) // bcrypt only uses the first 72 bytes
    .regex(/[A-Z]/, "Add at least one capital letter")
    .regex(/[0-9]/, "Add at least one number"),
  // Admin can't be chosen here. Only an admin can make someone an admin.
  role: z.enum(["customer", "owner"], "Choose customer or owner").default("customer"),
  photo: z.url().optional(),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const googleSchema = z.object({
  credential: z.string().min(1, "Google sign-in failed"),
});
