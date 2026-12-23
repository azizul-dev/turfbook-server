import { rateLimit } from "express-rate-limit";

// Stops password guessing: at most 10 login/register tries per 15 minutes from one IP.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true, // only wrong tries count, so testers who log in often are not blocked
  message: { message: "Too many attempts. Please wait 15 minutes and try again." },
});
