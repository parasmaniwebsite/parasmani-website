import express from "express";
import {
  createContact,
  getContacts,
  updateContactStatus,
  deleteContact,
  setContactSpam,
  getContact,
  addContactNote,
  setContactFollowUp,
  restoreContact,
} from "../controllers/contactController.js";

import authMiddleware from "../middlewares/authMiddleware.js";
import { contactLimiter } from "../middlewares/rateLimiters.js";

const router = express.Router();

router.post("/", contactLimiter, createContact);

router.get("/", authMiddleware, getContacts);

router.get("/:id", authMiddleware, getContact);

router.post("/:id/notes", authMiddleware, addContactNote);

router.patch("/:id/follow-up", authMiddleware, setContactFollowUp);

router.patch("/:id/restore", authMiddleware, restoreContact);

router.patch(
  "/:id/status",
  authMiddleware,
  updateContactStatus
);

router.patch("/:id/spam", authMiddleware, setContactSpam);

router.delete(
  "/:id",
  authMiddleware,
  deleteContact
);

export default router;