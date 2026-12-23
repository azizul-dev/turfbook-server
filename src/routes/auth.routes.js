import { Router } from "express";
import { googleLogin, login, logout, me, register } from "../controllers/auth.controller.js";
import { verifyToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { googleSchema, loginSchema, registerSchema } from "../validations/auth.validation.js";

const router = Router();

router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/google", authLimiter, validate(googleSchema), googleLogin);
router.post("/logout", logout);
router.get("/me", verifyToken, me);

export default router;
