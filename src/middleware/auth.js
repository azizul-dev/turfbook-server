import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";

// Step 1 for every private API: who is calling?
// Reads the JWT from the httpOnly cookie, checks its signature and expiry,
// then loads the user from the database and puts it on req.user.
export async function verifyToken(req, res, next) {
  const token = req.cookies?.token;
  if (!token) throw new AppError(401, "Please log in first");

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError(401, "Your session has expired. Please log in again");
  }

  // We read the user again (not only the token) so that a blocked user
  // or a changed role takes effect at once, not after the token expires.
  const user = await User.findById(payload.id);
  if (!user) throw new AppError(401, "Account not found. Please log in again");
  if (user.status === "blocked") throw new AppError(403, "Your account is blocked. Please contact support.");

  req.user = user;
  next();
}

// Step 2: is this user allowed here? Always used after verifyToken.
// Example: router.post("/", verifyToken, verifyRole("owner"), createTurf)
export function verifyRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError(403, "You don't have permission to do this");
    }
    next();
  };
}

// Admin-only routes
export const verifyAdmin = verifyRole("admin");
