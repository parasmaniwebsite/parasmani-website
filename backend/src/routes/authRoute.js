import express from "express";
import {
  registerAdmin,
  loginAdmin,
  verifyLoginCode,
  getMe,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
} from "../controllers/authController.js";
import authMiddleware from "../middlewares/authMiddleware.js";
import {
  forgotPasswordLimiter,
  verifyOtpLimiter,
  resetPasswordLimiter,
  loginLimiter,
  loginCodeLimiter,
} from "../middlewares/rateLimiters.js";

const router = express.Router();

router.post("/register", authMiddleware, registerAdmin);

// Login runs in two steps: the right password emails a code, and the code is
// traded for the session token.
router.post("/login", loginLimiter, loginAdmin);
router.post("/login/verify", loginCodeLimiter, verifyLoginCode);
router.get("/me", authMiddleware, getMe);

// Password reset runs in three steps: request a code, trade the code for a
// short-lived reset token, then set the new password with that token.
router.post("/forgot-password", forgotPasswordLimiter, forgotPassword);
router.post("/verify-otp", verifyOtpLimiter, verifyResetOtp);
router.post("/reset-password", resetPasswordLimiter, resetPassword);

export default router;
