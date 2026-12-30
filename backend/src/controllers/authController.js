import { sendServerError } from "../utils/http.js";
import Admin from "../models/admin.js";
import LoginCode from "../models/LoginCode.js";
import PasswordReset from "../models/PasswordReset.js";
import PushSubscription from "../models/PushSubscription.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import {
  sendLoginCode,
  sendPasswordResetOtp,
  sendPasswordChangedNotice,
} from "../utils/sendEmail.js";

import {
  OTP_TTL_MS,
  MAX_OTP_ATTEMPTS,
  RESEND_COOLDOWN_MS,
  MAX_OTP_REQUESTS_PER_HOUR,
  MAX_LOGIN_CODES_PER_HOUR,
  RESET_TOKEN_TTL_MS,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_BYTES,
  generateOtp,
  hashOtp,
  compareOtp,
  generateResetToken,
  hashResetToken,
  isValidOtpFormat,
} from "../utils/otp.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normaliseEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

/**
 * Admin emails were not stored case-normalised, so match case-insensitively
 * rather than assuming the stored casing. Collation strength 2 is a
 * case-insensitive exact match — not a regex, so no injection surface.
 */
const findAdminByEmail = (email) =>
  Admin.findOne({ email }).collation({ locale: "en", strength: 2 });

// Every /forgot-password outcome returns this same body. Confirming whether an
// address is registered would turn the endpoint into an account enumerator.
const FORGOT_PASSWORD_RESPONSE = {
  message:
    "If that email is registered, a verification code has been sent to it.",
};

// Likewise, every failed verification looks identical from outside: unknown
// address, wrong code, expired code and burned code are indistinguishable.
const INVALID_OTP_RESPONSE = {
  message: "Invalid or expired verification code.",
};

const validatePassword = (password) => {
  if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`;
  }

  if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) {
    return `Password must be at most ${PASSWORD_MAX_BYTES} bytes long.`;
  }

  return null;
};

export const registerAdmin = async (req, res) => {
  try {
    const email = normaliseEmail(req.body?.email);
    const { password } = req.body ?? {};

    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ message: "A valid email address is required." });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const existingAdmin = await findAdminByEmail(email);

    if (existingAdmin) {
      return res.status(400).json({
        message: "Admin already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await Admin.create({
      email,
      password: hashedPassword,
    });

    // Never echo the stored record: it carries the password hash.
    res.status(201).json({
      message: "Admin registered",
      admin: { _id: admin._id, email: admin.email },
    });
  } catch (error) {
    sendServerError(res, error);
  }
};

// Marks the token handed out between the two login steps. It carries no `id`, so
// authMiddleware never accepts it as a session.
const LOGIN_CODE_PURPOSE = "login-code";

const signLoginChallenge = (recordId) =>
  jwt.sign(
    { purpose: LOGIN_CODE_PURPOSE, code: String(recordId) },
    process.env.JWT_SECRET,
    { expiresIn: Math.floor(OTP_TTL_MS / 1000) },
  );

/** The LoginCode id inside a challenge, or null if it is not a valid one. */
const readLoginChallenge = (challenge) => {
  try {
    const { purpose, code } = jwt.verify(challenge, process.env.JWT_SECRET);
    return purpose === LOGIN_CODE_PURPOSE ? code : null;
  } catch {
    return null;
  }
};

/**
 * Step 1 of the admin login. A correct password never returns a session: it
 * emails a code and returns a short-lived challenge to send back with it.
 */
export const loginAdmin = async (req, res) => {
  try {
    const { password } = req.body ?? {};
    // normaliseEmail returns "" for anything that isn't a string, so an
    // operator object like {"$regex": "..."} never reaches the query.
    const email = normaliseEmail(req.body?.email);

    // One message for every failure, so login can't reveal which emails are
    // admin accounts.
    const invalid = () =>
      res.status(400).json({ message: "Invalid email or password" });

    if (!email || typeof password !== "string" || !password) {
      return invalid();
    }

    const admin = await findAdminByEmail(email);

    if (!admin) {
      return invalid();
    }

    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      return invalid();
    }

    const now = Date.now();

    const recentCodes = await LoginCode.find({
      admin: admin._id,
      createdAt: { $gte: new Date(now - 60 * 60 * 1000) },
    })
      .sort({ createdAt: -1 })
      .lean();

    const codeSent = (record, sentAt) =>
      res.status(200).json({
        message: "We sent a login code to your email.",
        needsCode: true,
        challenge: signLoginChallenge(record._id),
        resendInSeconds: Math.max(
          0,
          Math.ceil((sentAt + RESEND_COOLDOWN_MS - now) / 1000),
        ),
      });

    const latest = recentCodes[0];
    const latestSentAt = latest ? new Date(latest.createdAt).getTime() : 0;

    if (now - latestSentAt < RESEND_COOLDOWN_MS) {
      // Reloaded the page or pressed Login twice: the code just sent still works.
      if (!latest.consumedAt) return codeSent(latest, latestSentAt);

      return res.status(429).json({
        message: "Please wait a minute before asking for a new code.",
      });
    }

    if (recentCodes.length >= MAX_LOGIN_CODES_PER_HOUR) {
      return res.status(429).json({
        message: "Too many login codes were sent. Please try again in an hour.",
      });
    }

    const code = generateOtp();

    const record = await LoginCode.create({
      admin: admin._id,
      codeHash: await hashOtp(code),
      expiresAt: new Date(now + OTP_TTL_MS),
    });

    const delivered = await sendLoginCode({ to: admin.email, code });

    if (!delivered) {
      // Drop the row so a retry is not held up by the cooldown.
      await LoginCode.deleteOne({ _id: record._id });
      console.error("Failed to deliver admin login code");
      return res.status(502).json({
        message: "The login code could not be emailed. Please try again in a few minutes.",
      });
    }

    // Only the newest code may be valid. Done after sending, so a failed email
    // does not kill a code that did arrive.
    await LoginCode.updateMany(
      { admin: admin._id, consumedAt: null, _id: { $lt: record._id } },
      { $set: { consumedAt: new Date() } },
    );

    return codeSent(record, now);
  } catch (error) {
    sendServerError(res, error);
  }
};

/** Step 2: trade the challenge and the emailed code for a 7-day session. */
export const verifyLoginCode = async (req, res) => {
  try {
    const { challenge, code } = req.body ?? {};

    // `restart` tells the login page that this code can no longer work.
    const expired = () =>
      res.status(400).json({
        message: "This code has expired. Please ask for a new one.",
        restart: true,
      });

    const recordId =
      typeof challenge === "string" ? readLoginChallenge(challenge) : null;

    if (!recordId) {
      return expired();
    }

    if (!isValidOtpFormat(code)) {
      return res.status(400).json({ message: "Enter the 6-digit code from your email." });
    }

    // Charge the attempt before checking it, so parallel guesses can't slip
    // past the cap.
    const record = await LoginCode.findOneAndUpdate(
      {
        _id: recordId,
        consumedAt: null,
        expiresAt: { $gt: new Date() },
        attempts: { $lt: MAX_OTP_ATTEMPTS },
      },
      { $inc: { attempts: 1 } },
      { new: true },
    );

    if (!record) {
      return expired();
    }

    if (!(await compareOtp(code, record.codeHash))) {
      if (record.attempts >= MAX_OTP_ATTEMPTS) {
        await LoginCode.updateOne(
          { _id: record._id },
          { $set: { consumedAt: new Date() } },
        );
        return res.status(400).json({
          message: "Too many wrong codes. Please ask for a new one.",
          restart: true,
        });
      }

      return res.status(400).json({ message: "That code is not right. Please check it and try again." });
    }

    // Conditional, so one code can never open two sessions.
    const used = await LoginCode.findOneAndUpdate(
      { _id: record._id, consumedAt: null },
      { $set: { consumedAt: new Date() } },
    );

    const admin = used && (await Admin.findById(record.admin));

    // A password changed after the code was sent makes the code worthless.
    if (
      !admin ||
      (admin.passwordChangedAt && admin.passwordChangedAt > record.createdAt)
    ) {
      return expired();
    }

    const token = jwt.sign(
      { id: admin._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(200).json({
      message: "Login successful",
      token,
    });
  } catch (error) {
    sendServerError(res, error);
  }
};

/**
 * The signed-in admin's own record. The JWT carries only an id, so the admin
 * UI needs this to know which address a reset code would be sent to.
 * authMiddleware has already loaded and verified the account.
 */
export const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      admin: {
        _id: req.admin._id,
        email: req.admin.email,
      },
    });
  } catch (error) {
    return sendServerError(res, error);
  }
};

/**
 * Step 1 — email a one-time code.
 *
 * Always answers with FORGOT_PASSWORD_RESPONSE. Unknown address, throttled
 * address and successful send are deliberately indistinguishable, so this
 * cannot be used to discover which emails have admin accounts.
 */
export const forgotPassword = async (req, res) => {
  try {
    const email = normaliseEmail(req.body?.email);

    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({
        message: "A valid email address is required.",
      });
    }

    const admin = await findAdminByEmail(email);

    if (!admin) {
      return res.status(200).json(FORGOT_PASSWORD_RESPONSE);
    }

    const now = new Date();
    const windowStart = new Date(now.getTime() - 60 * 60 * 1000);

    const recentRequests = await PasswordReset.find({
      email,
      createdAt: { $gte: windowStart },
    })
      .sort({ createdAt: -1 })
      .select("createdAt")
      .lean();

    const lastRequest = recentRequests[0];

    // Throttled callers get the normal response with no email sent. Returning
    // 429 here would leak that the address is registered.
    if (recentRequests.length >= MAX_OTP_REQUESTS_PER_HOUR) {
      console.warn(`Password reset hourly cap reached for ${email}`);
      return res.status(200).json(FORGOT_PASSWORD_RESPONSE);
    }

    if (
      lastRequest &&
      now.getTime() - new Date(lastRequest.createdAt).getTime() <
        RESEND_COOLDOWN_MS
    ) {
      console.warn(`Password reset cooldown active for ${email}`);
      return res.status(200).json(FORGOT_PASSWORD_RESPONSE);
    }

    // Only the newest code may ever be valid.
    await PasswordReset.updateMany(
      { admin: admin._id, consumedAt: null },
      { $set: { consumedAt: now } },
    );

    const otp = generateOtp();

    const record = await PasswordReset.create({
      admin: admin._id,
      email,
      otpHash: await hashOtp(otp),
      otpExpiresAt: new Date(now.getTime() + OTP_TTL_MS),
    });

    const delivered = await sendPasswordResetOtp({ to: admin.email, otp });

    if (!delivered) {
      // Drop the row so the failed attempt does not eat the user's quota and a
      // retry starts clean. The response stays generic either way.
      await PasswordReset.deleteOne({ _id: record._id });
      console.error(`Failed to deliver password reset code to ${email}`);
    }

    return res.status(200).json(FORGOT_PASSWORD_RESPONSE);
  } catch (error) {
    console.error("forgotPassword failed:", error);
    return res.status(500).json({
      message: "Unable to process the request. Please try again later.",
    });
  }
};

/**
 * Step 2 — exchange a valid code for a single-use reset token.
 *
 * Keeping this separate from the reset itself means the code is burned the
 * moment it is used, the user learns immediately that it was wrong, and the
 * new password never travels in the same request as the emailed secret.
 */
export const verifyResetOtp = async (req, res) => {
  try {
    const email = normaliseEmail(req.body?.email);
    const { otp } = req.body ?? {};

    if (!EMAIL_PATTERN.test(email) || !isValidOtpFormat(otp)) {
      return res.status(400).json(INVALID_OTP_RESPONSE);
    }

    const now = new Date();

    const candidate = await PasswordReset.findOne({
      email,
      consumedAt: null,
      otpHash: { $ne: null },
      otpExpiresAt: { $gt: now },
    })
      .sort({ createdAt: -1 })
      .select("_id");

    if (!candidate) {
      return res.status(400).json(INVALID_OTP_RESPONSE);
    }

    // Charge the attempt before checking it. Incrementing first means parallel
    // guesses can never slip past the cap the way a read-then-write would.
    const record = await PasswordReset.findOneAndUpdate(
      {
        _id: candidate._id,
        consumedAt: null,
        otpExpiresAt: { $gt: now },
        attempts: { $lt: MAX_OTP_ATTEMPTS },
      },
      { $inc: { attempts: 1 } },
      { new: true },
    );

    if (!record) {
      return res.status(400).json(INVALID_OTP_RESPONSE);
    }

    const matches = await compareOtp(otp, record.otpHash);

    if (!matches) {
      if (record.attempts >= MAX_OTP_ATTEMPTS) {
        await PasswordReset.updateOne(
          { _id: record._id, consumedAt: null },
          { $set: { consumedAt: new Date() } },
        );
      }

      return res.status(400).json(INVALID_OTP_RESPONSE);
    }

    const resetToken = generateResetToken();

    // Clearing otpHash in the same conditional update makes verification a
    // single-winner operation: a replay finds otpHash already null.
    const verified = await PasswordReset.findOneAndUpdate(
      { _id: record._id, consumedAt: null, otpHash: { $ne: null } },
      {
        $set: {
          otpHash: null,
          verifiedAt: new Date(),
          resetTokenHash: hashResetToken(resetToken),
          resetTokenExpiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
        },
      },
      { new: true },
    );

    if (!verified) {
      return res.status(400).json(INVALID_OTP_RESPONSE);
    }

    return res.status(200).json({
      message: "Verification successful.",
      resetToken,
      expiresInSeconds: Math.floor(RESET_TOKEN_TTL_MS / 1000),
    });
  } catch (error) {
    console.error("verifyResetOtp failed:", error);
    return res.status(500).json({
      message: "Unable to process the request. Please try again later.",
    });
  }
};

/** Step 3 — set the new password using the token from step 2. */
export const resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body ?? {};

    if (typeof resetToken !== "string" || resetToken.length === 0) {
      return res.status(400).json({
        message: "Invalid or expired reset token.",
      });
    }

    const passwordError = validatePassword(newPassword);

    // Checked before the token is spent, so a weak password is a retry rather
    // than a restart of the whole flow.
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const now = new Date();

    const record = await PasswordReset.findOne({
      resetTokenHash: hashResetToken(resetToken),
      consumedAt: null,
      resetTokenExpiresAt: { $gt: now },
    });

    if (!record) {
      return res.status(400).json({
        message: "Invalid or expired reset token.",
      });
    }

    const admin = await Admin.findById(record.admin);

    if (!admin) {
      await PasswordReset.updateOne(
        { _id: record._id },
        { $set: { consumedAt: now } },
      );

      return res.status(400).json({
        message: "Invalid or expired reset token.",
      });
    }

    if (await bcrypt.compare(newPassword, admin.password)) {
      return res.status(400).json({
        message: "New password must be different from the current password.",
      });
    }

    // Conditional consume — whichever request wins gets to change the password,
    // any concurrent duplicate falls through to the invalid-token branch.
    const consumed = await PasswordReset.findOneAndUpdate(
      { _id: record._id, consumedAt: null },
      { $set: { consumedAt: now } },
    );

    if (!consumed) {
      return res.status(400).json({
        message: "Invalid or expired reset token.",
      });
    }

    admin.password = await bcrypt.hash(newPassword, 10);

    // JWT `iat` is whole seconds, rounded down, so back-date by a second to
    // avoid revoking a token minted inside the same second as the reset.
    admin.passwordChangedAt = new Date(Date.now() - 1000);

    await admin.save();

    // Login codes sent under the old password must not open a session. This also
    // clears the hourly count, so whoever knew it can't keep the owner out.
    await LoginCode.deleteMany({ admin: admin._id });

    // Signed out everywhere also means no more customer details on those phones.
    await PushSubscription.deleteMany({ admin: admin._id });

    // Any other in-flight reset for this admin is now meaningless.
    await PasswordReset.updateMany(
      { admin: admin._id, consumedAt: null },
      { $set: { consumedAt: new Date() } },
    );

    // Best-effort: the password is already changed, so a mail failure must not
    // turn a successful reset into an error for the user.
    sendPasswordChangedNotice({ to: admin.email }).catch((error) =>
      console.error("Password change notice failed:", error),
    );

    return res.status(200).json({
      message: "Password reset successfully. Please sign in again.",
    });
  } catch (error) {
    console.error("resetPassword failed:", error);
    return res.status(500).json({
      message: "Unable to process the request. Please try again later.",
    });
  }
};