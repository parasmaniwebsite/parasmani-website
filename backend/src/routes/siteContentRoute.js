import express from "express";
import {
  getContent,
  saveContentBatch,
  getContentHistory,
  restoreContentChange,
} from "../controllers/siteContentController.js";
import authMiddleware from "../middlewares/authMiddleware.js";
import { contentUpload } from "../middlewares/uploadMiddleware.js";
import { contentConfirmLimiter } from "../middlewares/rateLimiters.js";

const router = express.Router();

// ADMIN (declared before "/:key" so "history" is never read as a key)
router.post("/history/:id/restore", authMiddleware, contentConfirmLimiter, restoreContentChange);
router.get("/:key/history", authMiddleware, getContentHistory);
router.put("/:key", authMiddleware, contentConfirmLimiter, contentUpload.any(), saveContentBatch);

// PUBLIC
router.get("/:key", getContent);

export default router;
