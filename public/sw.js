// Pushes arrive without a payload (no encryption needed on the server): the worker fetches
// the newest notification with the session cookie, then shows it.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

async function showLatest() {
  const response = await fetch("/api/me/notifications/latest", { credentials: "include" });

  const latest = response.ok ? await response.json() : null;

  await self.registration.showNotification(latest?.title ?? "Tutorat", {
    body: latest?.body ?? "Vous avez une nouvelle notification.",
    icon: "/icons/icon-192.png",
    // Android draws the badge from its alpha alone: the full icon would show as a blank square.
    badge: "/icons/badge-96.png",
    tag: latest?.id ?? "tutorat",
    data: { link: latest?.link ?? "/accueil" },
  });

  if (latest && "setAppBadge" in self.navigator) {
    try {
      await self.navigator.setAppBadge(latest.unreadCount);
    } catch (error) {
      console.warn("App badge unavailable.", error);
    }
  }
}

self.addEventListener("push", (event) => {
  event.waitUntil(showLatest());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const link = new URL(event.notification.data?.link ?? "/accueil", self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((client) => new URL(client.url).origin === self.location.origin);

      if (open) {
        return open.navigate(link).then((client) => (client ?? open).focus());
      }

      return self.clients.openWindow(link);
    }),
  );
});
