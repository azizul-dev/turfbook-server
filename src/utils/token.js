import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

// The token only holds the user id and role. Never put secrets or passwords in a JWT:
// anyone can read its content, the signature only proves the server made it.
export function createToken(user) {
  return jwt.sign({ id: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: "7d" });
}

// httpOnly: JavaScript in the browser can't read the cookie, so an XSS attack can't steal it.
// secure: sent only over HTTPS when deployed.
// sameSite "lax": the browser doesn't send it with forms posted from other sites (CSRF protection).
// The frontend reaches the API through its own domain (Next.js rewrites), so "lax" is enough.
export const cookieOptions = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax",
  path: "/",
};

export function sendTokenCookie(res, user) {
  res.cookie("token", createToken(user), { ...cookieOptions, maxAge: SEVEN_DAYS });
}
