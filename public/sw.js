// Each push carries its notification, encrypted for this browser (RFC 8291), in the Declarative
// Web Push format Safari can also show by itself. A push without content falls back to fetching
// the newest notification with the session cookie.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();

      await Promise.all(
        names.filter((name) => name === "tutorat-build").map((name) => caches.delete(name)),
      );

      await self.clients.claim();
    })(),
  );
});

// The installed app has no reload button: offline, it must still open, then load its data once the
// network is back. Pages are the last app shell at once while a fresh copy is fetched for the next
// opening (the app reloads by itself if that old shell names a chunk a deploy removed); build
// files carry a hash in their name and never change, so they come from the cache first.
const SHELL_CACHE = "tutorat-shell";
// Renamed once to drop copies of index.html that were cached under missing chunk names.
const BUILD_CACHE = "tutorat-build-2";
const MAX_BUILD_FILES = 150;

function isAppPage(request, url) {
  return (
    request.mode === "navigate" &&
    url.origin === self.location.origin &&
    !url.pathname.startsWith("/api/") &&
    !url.pathname.startsWith("/cdn-cgi/")
  );
}

async function keepShell(response) {
  const cache = await caches.open(SHELL_CACHE);

  // Every page of the app is the same index.html: one copy serves them all.
  await cache.put("/", response);
}

async function freshPage(event) {
  const response = await fetch(event.request);

  if (response.ok && response.headers.get("content-type")?.includes("text/html")) {
    await keepShell(response.clone());
  }

  return response;
}

async function appPage(event) {
  const fresh = freshPage(event);

  const shell = await caches.match("/", { cacheName: SHELL_CACHE });

  if (shell) {
    // A failed refresh (offline) keeps the shell already there.
    event.waitUntil(fresh.catch(() => undefined));

    return shell;
  }

  return fresh;
}

async function keepBuildFile(request, response) {
  const cache = await caches.open(BUILD_CACHE);

  await cache.put(request, response);

  // Each release adds new names: the oldest files go first.
  const keys = await cache.keys();

  await Promise.all(
    keys.slice(0, Math.max(0, keys.length - MAX_BUILD_FILES)).map((key) => cache.delete(key)),
  );
}

async function buildFile(event) {
  const cached = await caches.match(event.request, { cacheName: BUILD_CACHE });

  if (cached) {
    return cached;
  }

  const response = await fetch(event.request);

  // A removed chunk is answered with index.html (200): caching it would break that name for good.
  if (response.ok && !response.headers.get("content-type")?.includes("text/html")) {
    event.waitUntil(keepBuildFile(event.request, response.clone()));
  }

  return response;
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  const url = new URL(event.request.url);

  if (isAppPage(event.request, url)) {
    event.respondWith(appPage(event));
  } else if (url.origin === self.location.origin && url.pathname.startsWith("/assets/")) {
    event.respondWith(buildFile(event));
  }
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
