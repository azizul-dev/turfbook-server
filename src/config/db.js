import mongoose from "mongoose";
import { env } from "./env.js";

// Connect to MongoDB once and reuse the connection.
// On Vercel the same server instance answers many requests, so we keep the promise.
let connection = null;

export function connectDB() {
  if (!connection) {
    connection = mongoose.connect(env.mongoUri).catch((error) => {
      connection = null; // let the next request try again
      throw error;
    });
  }
  return connection;
}
