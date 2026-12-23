import { Router } from "express";
import { createCheckout, getMyPayments, verifyPayment } from "../controllers/payment.controller.js";
import { verifyRole, verifyToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { checkoutSchema, verifyPaymentSchema } from "../validations/booking.validation.js";

const router = Router();
const customer = [verifyToken, verifyRole("customer")];

router.post("/checkout", customer, validate(checkoutSchema), createCheckout);
router.post("/verify", customer, validate(verifyPaymentSchema), verifyPayment);
router.get("/my", customer, getMyPayments);

export default router;
