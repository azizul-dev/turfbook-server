import { z } from "zod";

export const roleSchema = z.object({ role: z.enum(["customer", "owner", "admin"], "Choose a valid role") });
export const userStatusSchema = z.object({ status: z.enum(["active", "blocked"], "Choose a valid status") });
