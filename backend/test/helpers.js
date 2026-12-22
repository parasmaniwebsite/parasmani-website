import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

let mongod;

/** In-memory Mongo only: tests must never reach a real database. */
export const startTestDb = async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri();
  process.env.JWT_SECRET = "test-secret";
  // Set (even empty) before app import: dotenv never overrides existing vars,
  // so a developer's real .env can't leak keys or send mail from tests.
  process.env.RESEND_API_KEY = "";
  process.env.LEAD_ALERT_EMAILS = "";
  process.env.VAPID_PUBLIC_KEY = "";
  process.env.VAPID_PRIVATE_KEY = "";
  process.env.CRON_SECRET = "test-cron";
  process.env.IMAGEKIT_PUBLIC_KEY = "test";
  process.env.IMAGEKIT_PRIVATE_KEY = "test";
  process.env.IMAGEKIT_URL_ENDPOINT = "https://ik.imagekit.io/test";
  // Tests create documents directly, before any request has opened the pool.
  const { connectDB } = await import("../src/utils/db.js");
  await connectDB();
};

export const stopTestDb = async () => {
  await mongoose.disconnect();
  globalThis.__mongooseCache = { conn: null, promise: null };
  if (mongod) await mongod.stop();
};

export const clearDb = async () => {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
};

export const getApp = async () => (await import("../src/app.js")).default;

export const makeAdminToken = async () => {
  const { default: Admin } = await import("../src/models/admin.js");
  const admin = await Admin.create({
    email: `admin${Date.now()}${Math.random()}@test.local`,
    password: "x".repeat(60),
  });
  return jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn: "1h" });
};
