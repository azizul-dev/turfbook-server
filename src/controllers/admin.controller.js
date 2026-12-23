import User from "../models/User.js";
import Turf from "../models/Turf.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import AppError from "../utils/AppError.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/admin/users?search=&role=
export async function getUsers(req, res) {
  const search = String(req.query.search ?? "").trim().slice(0, 50);
  const role = String(req.query.role ?? "all");

  const filter = {};
  if (["customer", "owner", "admin"].includes(role)) filter.role = role;
  if (search) {
    const text = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: text }, { email: text }];
  }
  const users = await User.find(filter).sort({ createdAt: 1 });
  res.json({ users });
}

// An admin can change other users, never their own account.
// Otherwise the last admin could remove their own admin role or block themself.
async function findOtherUser(userId, admin) {
  if (admin._id.equals(userId)) throw new AppError(403, "You can't change your own account");
  const user = await User.findById(userId);
  if (!user) throw new AppError(404, "User not found");
  return user;
}

// PATCH /api/admin/users/:id/role  { role }
export async function updateUserRole(req, res) {
  const user = await findOtherUser(req.params.id, req.user);
  user.role = req.body.role;
  await user.save();
  res.json({ user });
}

// PATCH /api/admin/users/:id/status  { status: "active" | "blocked" }
// A blocked user is stopped at once: verifyToken reads the status on every request.
export async function updateUserStatus(req, res) {
  const user = await findOtherUser(req.params.id, req.user);
  user.status = req.body.status;
  await user.save();
  res.json({ user });
}

// GET /api/admin/bookings?status=
export async function getAllBookings(req, res) {
  const filter = {};
  const statuses = ["pending", "paid", "approved", "completed", "cancelled"];
  if (statuses.includes(req.query.status)) filter.status = req.query.status;
  const bookings = await Booking.find(filter).sort({ date: -1, startHour: -1 });
  res.json({ bookings });
}

// GET /api/admin/payments
export async function getAllPayments(req, res) {
  const payments = await Payment.find().sort({ createdAt: -1 });
  res.json({ payments });
}

// GET /api/admin/stats
export async function getAdminStats(req, res) {
  // Run the counts in parallel, MongoDB does the math
  const [users, owners, turfs, bookings, moneyByStatus, byStatus, newestUsers] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "owner" }),
    Turf.countDocuments(),
    Booking.countDocuments(),
    Payment.aggregate([{ $group: { _id: "$status", total: { $sum: "$amount" } } }]),
    Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    User.find().sort({ createdAt: -1 }).limit(4),
  ]);

  const money = (status) => moneyByStatus.find((m) => m._id === status)?.total ?? 0;
  const statuses = ["pending", "paid", "approved", "completed", "cancelled"];
  res.json({
    users,
    owners,
    turfs,
    bookings,
    revenue: money("succeeded"), // refunded money is not counted
    refunded: money("refunded"),
    bookingsByStatus: statuses.map((status) => ({
      status,
      count: byStatus.find((s) => s._id === status)?.count ?? 0,
    })),
    newestUsers,
  });
}
