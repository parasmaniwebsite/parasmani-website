import express from "express";
import {
  getContent,
  updateContentItem,
  getContentHistory,
  restoreContentChange,
} from "../controllers/siteContentController.js";
import authMiddleware from "../middlewares/authMiddleware.js";
import upload from "../middlewares/uploadMiddleware.js";

const router = express.Router();

// ADMIN (declared before "/:key" so "history" is never read as a key)
router.post("/history/:id/restore", authMiddleware, restoreContentChange);
router.get("/:key/history", authMiddleware, getContentHistory);
router.put("/:key/:index", authMiddleware, upload.single("image"), updateContentItem);

// PUBLIC
router.get("/:key", getContent);

export default router;
