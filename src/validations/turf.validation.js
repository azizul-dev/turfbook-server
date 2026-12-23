// Same rules as the frontend turf form (turfbook-client/src/lib/validations.ts)
import { z } from "zod";

export const turfSchema = z
  .object({
    name: z.string("Enter the turf name").trim().min(3, "Name must be at least 3 characters").max(60, "Keep the name under 60 characters"),
    category: z.enum(["Football", "Cricket", "Badminton"], "Choose a sport"),
    area: z.string("Enter the area").trim().min(2, "Enter the area, e.g. Mirpur").max(40),
    address: z.string("Enter the full address").trim().min(8, "Enter the full address").max(150),
    pricePerHour: z
      .number("Enter a price")
      .int("Use a whole number")
      .min(500, "Price must be at least ৳500")
      .max(20000, "Price can't be more than ৳20,000"),
    openHour: z.number("Choose the opening time").int().min(0).max(23),
    closeHour: z.number("Choose the closing time").int().min(1).max(24),
    image: z.url("Enter a valid image link (https://...)").startsWith("https://", "Use a secure image link that starts with https://"),
    description: z.string("Write a description").trim().min(20, "Write at least 20 characters").max(500, "Keep it under 500 characters"),
    facilities: z.array(z.string().max(30), "Pick at least one facility").min(1, "Pick at least one facility").max(20),
  })
  .refine((data) => data.closeHour > data.openHour, {
    message: "Closing time must be after opening time",
    path: ["closeHour"],
  });

// Find Turfs page: ?search=&category=&area=&sort=&page=
// Bad values fall back to safe defaults instead of breaking the page.
export const turfQuerySchema = z.object({
  search: z.string().trim().max(50).catch(""),
  category: z.enum(["Football", "Cricket", "Badminton"]).optional().catch(undefined),
  area: z.string().trim().max(40).optional().catch(undefined),
  sort: z.enum(["rating", "price-asc", "price-desc", "name"]).catch("rating"),
  page: z.coerce.number().int().min(1).catch(1),
});
