import crypto from "crypto";
import { sendServerError } from "../utils/http.js";
import { isPushEndpoint, pushConfigured, sendPush } from "../utils/push.js";
import { endOfTodayIst } from "../utils/ist.js";
import PushSubscription from "../models/PushSubscription.js";
import Contact from "../models/Contact.js";

export const getPushKey = (req, res) =>
  res.json({
    success: true,
    enabled: pushConfigured(),
    publicKey: pushConfigured() ? process.env.VAPID_PUBLIC_KEY : null,
  });

export const subscribe = async (req, res) => {
  try {
    const { endpoint, keys } = req.body ?? {};
    const validKey = (k) => typeof k === "string" && /^[A-Za-z0-9_=-]{10,200}$/.test(k);

    if (!isPushEndpoint(endpoint) || !validKey(keys?.p256dh) || !validKey(keys?.auth)) {
      return res.status(400).json({ success: false, message: "This device cannot receive alerts." });
    }

    await PushSubscription.findOneAndUpdate(
      { endpoint },
      { admin: req.adminId, endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } },
      { upsert: true, runValidators: true },
    );
    res.status(201).json({ success: true });
  } catch (error) {
    sendServerError(res, error);
  }
};

export const unsubscribe = async (req, res) => {
  try {
    const { endpoint } = req.body ?? {};
    if (typeof endpoint === "string") {
      await PushSubscription.deleteOne({ endpoint, admin: req.adminId });
    }
    res.json({ success: true });
  } catch (error) {
    sendServerError(res, error);
  }
};

export const sendTest = async (req, res) => {
  try {
    const sent = await sendPush(
      { title: "Alerts are working", body: "New enquiries will show up here.", url: "/admin/enquiries", tag: "test" },
      { admin: req.adminId },
    );
    if (!sent) {
      return res.status(502).json({ success: false, message: "The test alert could not be sent." });
    }
    res.json({ success: true, sent });
  } catch (error) {
    sendServerError(res, error);
  }
};

/**
 * Once a day (backend/vercel.json "crons"). Vercel sends CRON_SECRET as a
 * bearer token; without that variable the route stays closed.
 */
export const sendFollowUpReminders = async (req, res) => {
  try {
    const expected = `Bearer ${process.env.CRON_SECRET}`;
    const given = req.headers.authorization || "";
    const hash = (s) => crypto.createHash("sha256").update(s).digest();
    if (!process.env.CRON_SECRET || !crypto.timingSafeEqual(hash(given), hash(expected))) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const due = await Contact.countDocuments({
      followUpAt: { $ne: null, $lt: endOfTodayIst() },
      status: { $ne: "Closed" },
      isSpam: { $ne: true },
      deletedAt: null,
    });

    const sent = due
      ? await sendPush({
          title: due === 1 ? "1 follow-up due today" : `${due} follow-ups due today`,
          body: "Tap to see who to call.",
          url: "/admin/enquiries?view=due",
          tag: "follow-ups",
        })
      : 0;
    res.json({ success: true, due, sent });
  } catch (error) {
    sendServerError(res, error);
  }
};
