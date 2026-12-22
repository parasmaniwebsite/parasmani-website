import express from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import {
  getPushKey,
  subscribe,
  unsubscribe,
  sendTest,
  sendFollowUpReminders,
} from "../controllers/pushController.js";

const router = express.Router();

// Called by Vercel's scheduler, checked against CRON_SECRET.
router.get("/reminders", sendFollowUpReminders);

router.get("/key", authMiddleware, getPushKey);
router.post("/subscribe", authMiddleware, subscribe);
router.post("/unsubscribe", authMiddleware, unsubscribe);
router.post("/test", authMiddleware, sendTest);

export default router;
