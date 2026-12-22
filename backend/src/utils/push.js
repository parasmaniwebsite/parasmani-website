import { sendNotification } from "web-push";
import PushSubscription from "../models/PushSubscription.js";

/**
 * Phone alerts for the admin app (Web Push). Off until VAPID_PUBLIC_KEY and
 * VAPID_PRIVATE_KEY are set in the hosting dashboard.
 */
export const pushConfigured = () =>
  Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

// Same reasoning as the lead email: never hold up the visitor's form.
export const PUSH_TIMEOUT_MS = 3000;

/* The server posts to whatever address a subscription carries, so only the
   real browser push services are accepted. */
const PUSH_HOSTS = [
  /^web\.push\.apple\.com$/,
  /^fcm\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^[a-z0-9-]+\.notify\.windows\.com$/,
];

export const isPushEndpoint = (value) => {
  if (typeof value !== "string" || value.length > 2000) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.port && PUSH_HOSTS.some((h) => h.test(url.hostname));
  } catch {
    return false;
  }
};

/** Sends to every match and returns how many were accepted. Never throws. */
export const sendPush = async (payload, filter = {}) => {
  if (!pushConfigured()) return 0;

  const options = {
    TTL: 24 * 60 * 60,
    urgency: "high",
    timeout: PUSH_TIMEOUT_MS,
    vapidDetails: {
      subject: process.env.VAPID_SUBJECT || "https://www.parasmanicopper.com",
      publicKey: process.env.VAPID_PUBLIC_KEY,
      privateKey: process.env.VAPID_PRIVATE_KEY,
    },
  };

  try {
    const subs = await PushSubscription.find(filter).lean();
    const results = await Promise.all(
      subs.map(async (sub) => {
        try {
          await sendNotification(
            { endpoint: sub.endpoint, keys: sub.keys },
            JSON.stringify(payload),
            options,
          );
          return true;
        } catch (error) {
          // 404/410: the app was removed or alerts were switched off there.
          if (error.statusCode === 404 || error.statusCode === 410) {
            await PushSubscription.deleteOne({ _id: sub._id });
          } else {
            console.error("Phone alert failed:", error.statusCode || error.message);
          }
          return false;
        }
      }),
    );
    return results.filter(Boolean).length;
  } catch (error) {
    console.error("Phone alerts failed:", error.message);
    return 0;
  }
};

export const sendLeadPush = (contact) =>
  sendPush({
    title: `New enquiry: ${contact.fullName}`,
    body: String(contact.message || "").replace(/\s+/g, " ").slice(0, 120),
    url: `/admin/enquiries?open=${contact._id}`,
    tag: `lead-${contact._id}`,
  });
