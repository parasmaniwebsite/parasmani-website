import RateLimit from "../models/RateLimit.js";

/**
 * express-rate-limit Store backed by MongoDB, so limits hold across
 * serverless instances. Each limiter gets its own prefix so counters for
 * login, contact form, etc. never mix.
 */
export class MongoStore {
  constructor({ prefix }) {
    this.prefix = `${prefix}:`;
    this.localKeys = false;
  }

  init(options) {
    this.windowMs = options.windowMs;
  }

  async increment(key) {
    const now = new Date();
    const freshReset = new Date(now.getTime() + this.windowMs);
    const expired = {
      $or: [{ $eq: [{ $type: "$resetAt" }, "missing"] }, { $lte: ["$resetAt", now] }],
    };

    // One atomic update: start a new window if the old one is over, otherwise
    // add a hit. Both $cond read the document as it was before this update.
    const doc = await RateLimit.findOneAndUpdate(
      { key: this.prefix + key },
      [
        {
          $set: {
            hits: { $cond: [expired, 1, { $add: ["$hits", 1] }] },
            resetAt: { $cond: [expired, freshReset, "$resetAt"] },
          },
        },
      ],
      { upsert: true, new: true, updatePipeline: true },
    );

    return { totalHits: doc.hits, resetTime: doc.resetAt };
  }

  async decrement(key) {
    await RateLimit.updateOne(
      { key: this.prefix + key, hits: { $gt: 0 } },
      { $inc: { hits: -1 } },
    );
  }

  async resetKey(key) {
    await RateLimit.deleteOne({ key: this.prefix + key });
  }
}

export default MongoStore;
