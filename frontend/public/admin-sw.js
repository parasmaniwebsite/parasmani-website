/* Phone alerts for the admin app. Registered with scope /admin only, so it
   never touches the public site. It stores nothing: the app always loads
   fresh from the server. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    /* unreadable alert: show the general one below */
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "New enquiry", {
      body: data.body || "Open the app to see it.",
      icon: "/admin-icon-192.png?v=2",
      tag: data.tag,
      data: { url: data.url || "/admin/enquiries" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/admin/enquiries", self.location.origin);
  // Only ever open the admin itself.
  const url =
    target.origin === self.location.origin && target.pathname.startsWith("/admin")
      ? target.href
      : `${self.location.origin}/admin/enquiries`;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((w) => new URL(w.url).pathname.startsWith("/admin"));
      if (open) {
        try {
          await open.navigate(url);
          return await open.focus();
        } catch {
          /* some browsers refuse navigate(): open a new window instead */
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});
