import mongoose from "mongoose";

/**
 * Rate-limit counters shared by every server instance. On Vercel each
 * serverless instance has its own memory, so an in-memory counter resets
 * constantly and limits almost nothing; MongoDB is the one place all
 * instances see. Expired windows are removed by the TTL index.
 */
const rateLimitSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  hits: { type: Number, required: true, default: 0 },
  resetAt: { type: Date, required: true },
});

rateLimitSchema.index({ resetAt: 1 }, { expireAfterSeconds: 0 });

const RateLimit = mongoose.model("RateLimit", rateLimitSchema);

export default RateLimit;
