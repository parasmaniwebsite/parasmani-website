import rateLimit from "express-rate-limit";
import { MongoStore } from "../utils/mongoRateLimitStore.js";

/**
 * IP-level throttles. These sit in front of the per-account limits in the
 * controller and do a different job: the controller stops one address being
 * spammed, these stop one host walking through many addresses.
 *
 * Keyed by IP, never by email — a 429 that depended on the address would tell
 * an attacker which addresses exist, which is exactly what the generic
 * responses in authController are there to prevent.
 *
 * Counters live in MongoDB (MongoStore), not process memory: production runs
 * on Vercel serverless, where every instance has its own memory and an
 * in-memory counter would reset constantly.
 */
const baseOptions = {
  standardHeaders: "draft-7",
  legacyHeaders: false,
};

const tooMany = (message) => (req, res) => res.status(429).json({ message });

export const forgotPasswordLimiter = rateLimit({
  ...baseOptions,
  store: new MongoStore({ prefix: "forgotPassword" }),
  windowMs: 60 * 60 * 1000,
  limit: 10,
  handler: tooMany("Too many password reset requests. Please try again later."),
});

export const verifyOtpLimiter = rateLimit({
  ...baseOptions,
  store: new MongoStore({ prefix: "verifyOtp" }),
  windowMs: 15 * 60 * 1000,
  limit: 20,
  handler: tooMany("Too many verification attempts. Please try again later."),
});

export const resetPasswordLimiter = rateLimit({
  ...baseOptions,
  store: new MongoStore({ prefix: "resetPassword" }),
  windowMs: 60 * 60 * 1000,
  limit: 20,
  handler: tooMany("Too many reset attempts. Please try again later."),
});

// Login had no brute-force ceiling at all; failed sign-ins are what matter, so
// successful ones are not counted against the limit.
export const loginLimiter = rateLimit({
  ...baseOptions,
  store: new MongoStore({ prefix: "login" }),
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  handler: tooMany("Too many login attempts. Please try again later."),
});

// Second login step. The per-code attempt cap is the real guard; this stops one
// host from hammering the endpoint.
export const loginCodeLimiter = rateLimit({
  ...baseOptions,
  store: new MongoStore({ prefix: "loginCode" }),
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  handler: tooMany("Too many wrong codes. Please wait 15 minutes and try again."),
});

// Public enquiry form. Loose on purpose: Indian mobile networks and offices put
// many people behind one IP, and spam is tagged anyway, so this only has to
// stop floods. If the counter store hiccups, let the enquiry through (fail
// open): losing a real lead is worse than one unthrottled request.
export const contactLimiterOptions = {
  ...baseOptions,
  windowMs: 60 * 60 * 1000,
  limit: 20,
  passOnStoreError: true,
  handler: tooMany("Too many enquiries from your connection. Please try again later or contact us on WhatsApp."),
};

export const contactLimiter = rateLimit({
  ...contactLimiterOptions,
  store: new MongoStore({ prefix: "contact" }),
});


// Password re-confirmation on Site Content saves and undo. Only failures
// count, so normal editing is never slowed down.
export const contentConfirmLimiter = rateLimit({
  ...baseOptions,
  store: new MongoStore({ prefix: "contentConfirm" }),
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  handler: tooMany("Too many wrong passwords. Please wait 15 minutes and try again."),
});
