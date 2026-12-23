import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { env } from "../config/env.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { cookieOptions, sendTokenCookie } from "../utils/token.js";

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, password, role, photo } = req.body;
  if (await User.exists({ email })) throw new AppError(409, "An account with this email already exists");

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10), // store only the hash
    role,
    photo: photo || `https://i.pravatar.cc/150?u=${encodeURIComponent(email)}`,
  });
  sendTokenCookie(res, user);
  res.status(201).json({ user });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password");

  // Same message for "no such email" and "wrong password",
  // so nobody can find out which emails have accounts
  const ok = user?.password && (await bcrypt.compare(password, user.password));
  if (!ok) {
    if (user && user.provider === "google" && !user.password) {
      throw new AppError(400, "This account uses Google. Please continue with Google");
    }
    throw new AppError(401, "Wrong email or password");
  }
  if (user.status === "blocked") throw new AppError(403, "Your account is blocked. Please contact support.");

  sendTokenCookie(res, user);
  res.json({ user });
}

// POST /api/auth/google
// The browser gets an ID token from Google and sends it here.
// We ask Google's library to check it, so a fake token is rejected.
export async function googleLogin(req, res) {
  if (!env.googleClientId) throw new AppError(503, "Google login is not set up yet");

  let profile;
  try {
    const client = new OAuth2Client(env.googleClientId);
    const ticket = await client.verifyIdToken({ idToken: req.body.credential, audience: env.googleClientId });
    profile = ticket.getPayload();
  } catch {
    throw new AppError(401, "Google sign-in failed. Please try again");
  }
  if (!profile?.email || !profile.email_verified) throw new AppError(401, "Your Google email is not verified");

  // First Google login creates a customer account
  let user = await User.findOne({ email: profile.email.toLowerCase() });
  if (!user) {
    user = await User.create({
      name: profile.name || profile.email.split("@")[0],
      email: profile.email,
      photo: profile.picture || "",
      provider: "google",
    });
  }
  if (user.status === "blocked") throw new AppError(403, "Your account is blocked. Please contact support.");

  sendTokenCookie(res, user);
  res.json({ user });
}

// POST /api/auth/logout
export function logout(req, res) {
  res.clearCookie("token", cookieOptions);
  res.json({ message: "Logged out" });
}

// GET /api/auth/me  (verifyToken already loaded the user)
export function me(req, res) {
  res.json({ user: req.user });
}
