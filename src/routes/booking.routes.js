import { Router } from "express";
import * as booking from "../controllers/booking.controller.js";
import { verifyRole, verifyToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { statusSchema } from "../validations/booking.validation.js";

const router = Router();
const customer = [verifyToken, verifyRole("customer")];
const owner = [verifyToken, verifyRole("owner")];

router.get("/my", customer, booking.getMyBookings);
router.patch("/:id/cancel", customer, booking.cancelBooking);

router.get("/owner", owner, booking.getOwnerBookings);
router.get("/owner/stats", owner, booking.getOwnerStats);
router.patch("/:id/status", owner, validate(statusSchema), booking.updateBookingStatus);

export default router;
