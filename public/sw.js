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

async function openLink(link) {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });

  const open = windows.find((client) => new URL(client.url).origin === self.location.origin);

  if (open) {
    // The open app moves inside itself: navigate() would reload it, and it rejects for a page
    // this worker does not control.
    open.postMessage({ type: "open-link", link });

    return open.focus();
  }

  return self.clients.openWindow(new URL(link, self.location.origin).href);
}

async function markRead(id) {
  await fetch(`/api/me/notifications/${encodeURIComponent(id)}/read`, {
    method: "POST",
    credentials: "include",
  });
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const { id, link = "/accueil" } = event.notification.data ?? {};

  event.waitUntil(Promise.all([openLink(link), id ? markRead(id) : undefined]));
});
