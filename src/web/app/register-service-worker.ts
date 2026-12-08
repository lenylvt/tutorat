/**
 * Registers the worker for everyone, not only push subscribers: it keeps the app shell so the
 * installed app opens offline. Not in dev, where it would hold on to files Vite changes at every save.
 */
export async function registerServiceWorker() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) {
    return;
  }

  try {
    await navigator.serviceWorker.register("/sw.js");
  } catch (error) {
    console.warn("Service worker unavailable.", error);
  }
}
