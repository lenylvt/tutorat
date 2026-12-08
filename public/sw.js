// Each push carries its notification, encrypted for this browser (RFC 8291), in the Declarative
// Web Push format Safari can also show by itself. A push without content falls back to fetching
// the newest notification with the session cookie.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

async function updateBadge(unreadCount) {
  if (typeof unreadCount !== "number" || !("setAppBadge" in self.navigator)) {
    return;
  }

  try {
    await self.navigator.setAppBadge(unreadCount);
  } catch (error) {
    console.warn("App badge unavailable.", error);
  }
}

async function show(notification) {
  const data = notification.data ?? {};

  await self.registration.showNotification(notification.title ?? "Tutorat", {
    body: notification.body ?? "Vous avez une nouvelle notification.",
    lang: "fr-FR",
    icon: "/icons/icon-192.png",
    // Android draws the badge from its alpha alone: the full icon would show as a blank square.
    badge: "/icons/badge-96.png",
    tag: notification.tag ?? data.id ?? "tutorat",
    data: { id: data.id, link: data.link ?? "/accueil" },
  });

  await updateBadge(data.unreadCount);
}

async function showLatest() {
  const response = await fetch("/api/me/notifications/latest", { credentials: "include" });

  const latest = response.ok ? await response.json() : null;

  await show({
    title: latest?.title,
    body: latest?.body,
    tag: latest?.id,
    data: { id: latest?.id, link: latest?.link, unreadCount: latest?.unreadCount },
  });
}

function pushedNotification(event) {
  try {
    return event.data?.json()?.notification ?? null;
  } catch {
    return null;
  }
}

self.addEventListener("push", (event) => {
  const notification = pushedNotification(event);

  event.waitUntil(notification ? show(notification) : showLatest());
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
