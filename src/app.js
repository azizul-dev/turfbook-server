import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.routes.js";
import turfRoutes from "./routes/turf.routes.js";
import bookingRoutes from "./routes/booking.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import adminRoutes from "./routes/admin.routes.js";

const app = express();
app.disable("x-powered-by"); // don't tell visitors which framework we use

// 1. Allow the frontend to call us and send its cookie
app.use(cors({ origin: env.clientUrl, credentials: true }));
// 2. Read JSON bodies and cookies
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
// 3. Make sure the database is connected before any route runs
app.use(async (req, res, next) => {
  await connectDB();
  next();
});

app.get("/", (req, res) => res.json({ message: "TurfBook API is running" }));

app.use("/api/auth", authRoutes);
app.use("/api/turfs", turfRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin", adminRoutes);

// 4. Unknown URL, then every error
app.use(notFound);
app.use(errorHandler);

export default app;
