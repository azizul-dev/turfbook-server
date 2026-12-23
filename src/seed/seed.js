// Fills the database with demo data: npm run seed
// WARNING: it deletes all existing users, turfs, bookings and payments first.
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import Turf from "../models/Turf.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";

const DEMO_PASSWORD = "Demo@123"; // every demo account uses this password

const data = JSON.parse(await readFile(new URL("./data.json", import.meta.url), "utf8"));

// The demo data uses short ids like "u1" and "t1". MongoDB needs ObjectIds,
// so each short id gets a new ObjectId and we keep the links between them.
const ids = new Map();
const idFor = (shortId) => {
  if (!ids.has(shortId)) ids.set(shortId, new mongoose.Types.ObjectId());
  return ids.get(shortId);
};

await connectDB();

// SAFETY: the seed deletes data, so it only runs on a database named "turfbook".
// A connection string without a database name connects to "test", which may hold other projects.
const dbName = mongoose.connection.db.databaseName;
if (dbName !== "turfbook") {
  console.error(`Stopped: connected to database "${dbName}", not "turfbook". Nothing was changed.`);
  console.error('Add the database name to MONGODB_URI, e.g. ...mongodb.net/turfbook?retryWrites=true');
  await mongoose.disconnect();
  process.exit(1);
}
console.log(`Connected to "${dbName}". Removing old TurfBook data...`);
await Promise.all([User.deleteMany(), Turf.deleteMany(), Booking.deleteMany(), Payment.deleteMany()]);

const password = await bcrypt.hash(DEMO_PASSWORD, 10);
await User.insertMany(
  data.users.map((u) => ({ ...u, _id: idFor(u._id), password, provider: "email", createdAt: new Date(u.createdAt) })),
);

await Turf.insertMany(data.turfs.map((t) => ({ ...t, _id: idFor(t._id), ownerId: idFor(t.ownerId) })));

await Booking.insertMany(
  data.bookings.map((b) => ({
    ...b,
    _id: idFor(b._id),
    turfId: idFor(b.turfId),
    customerId: idFor(b.customerId),
    createdAt: new Date(b.createdAt),
  })),
);

const customerOf = new Map(data.bookings.map((b) => [b._id, b.customerId]));
await Payment.insertMany(
  data.payments.map((p) => ({
    ...p,
    _id: idFor(p._id),
    bookingId: idFor(p.bookingId),
    customerId: idFor(customerOf.get(p.bookingId)),
    createdAt: new Date(p.createdAt),
  })),
);

// Build the indexes now (the unique "no double booking" index too)
await Promise.all([User.syncIndexes(), Turf.syncIndexes(), Booking.syncIndexes(), Payment.syncIndexes()]);

console.log(
  `Done: ${data.users.length} users, ${data.turfs.length} turfs, ${data.bookings.length} bookings, ${data.payments.length} payments.`,
);
console.log(`Every demo account's password: ${DEMO_PASSWORD}`);
await mongoose.disconnect();
