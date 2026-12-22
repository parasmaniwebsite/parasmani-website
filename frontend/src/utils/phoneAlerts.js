import api from "./serviceAPI";

/* New-enquiry alerts on this phone or browser (Web Push). On iPhone they work
   only in the app added to the Home Screen, iOS 16.4 or later. */
const SW_URL = "/admin-sw.js";
const SCOPE = "/admin";

export const isInstalledApp = () =>
  window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

export const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export const alertsSupported = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const currentSubscription = async () => {
  if (!alertsSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration(SCOPE);
  return registration ? registration.pushManager.getSubscription() : null;
};

/** "unsupported" | "install" | "blocked" | "unavailable" | "off" | "on" */
export const alertsState = async () => {
  if (isIos() && !isInstalledApp()) return "install";
  if (!alertsSupported()) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const { data } = await api.get("/api/push/key");
  if (!data.enabled) return "unavailable";
  const subscription = await currentSubscription();
  if (!subscription || Notification.permission !== "granted") return "off";
  // Saved again on each visit, in case the server's copy was removed.
  await api.post("/api/push/subscribe", subscription.toJSON());
  return "on";
};

const keyBytes = (base64url) => {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
};

const activeRegistration = async () => {
  const registration = await navigator.serviceWorker.register(SW_URL, { scope: SCOPE });
  if (registration.active) return registration;
  const worker = registration.installing || registration.waiting;
  await new Promise((resolve, reject) => {
    const check = () => {
      if (worker.state === "activated") resolve();
      if (worker.state === "redundant") reject(new Error("Alerts could not start. Please try again."));
    };
    worker.addEventListener("statechange", check);
    check();
  });
  return registration;
};

export const turnAlertsOn = async () => {
  // Asked first: iPhone only shows the question directly after a tap.
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Alerts were not allowed on this phone.");
  const { data } = await api.get("/api/push/key");
  if (!data.publicKey) throw new Error("Alerts are not set up on the server yet.");
  const registration = await activeRegistration();
  const old = await registration.pushManager.getSubscription();
  if (old) await old.unsubscribe();
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: keyBytes(data.publicKey),
  });
  await api.post("/api/push/subscribe", subscription.toJSON());
};

export const turnAlertsOff = async () => {
  const subscription = await currentSubscription();
  if (!subscription) return;
  await api.post("/api/push/unsubscribe", { endpoint: subscription.endpoint });
  await subscription.unsubscribe();
};

export const sendTestAlert = () => api.post("/api/push/test");
