import mongoose from "mongoose";

/**
 * One document per login code emailed after a correct password. Only the hash
 * of the code is stored.
 */
const loginCodeSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },

    codeHash: {
      type: String,
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    attempts: {
      type: Number,
      default: 0,
    },

    // Set once the code is used, burned by wrong guesses, or replaced.
    consumedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Housekeeping only: expiry is always enforced in code. An hour, because the
// hourly cap counts these rows.
loginCodeSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 });

// "Codes sent to this admin, newest first".
loginCodeSchema.index({ admin: 1, createdAt: -1 });

export default mongoose.model("LoginCode", loginCodeSchema);
