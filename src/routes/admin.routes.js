import { Router } from "express";
import * as admin from "../controllers/admin.controller.js";
import { verifyAdmin, verifyToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { roleSchema, userStatusSchema } from "../validations/admin.validation.js";

const router = Router();

// Every admin route: first "who are you?" (verifyToken), then "are you an admin?" (verifyAdmin)
router.use(verifyToken, verifyAdmin);

router.get("/stats", admin.getAdminStats);
router.get("/users", admin.getUsers);
router.patch("/users/:id/role", validate(roleSchema), admin.updateUserRole);
router.patch("/users/:id/status", validate(userStatusSchema), admin.updateUserStatus);
router.get("/bookings", admin.getAllBookings);
router.get("/payments", admin.getAllPayments);

export default router;
