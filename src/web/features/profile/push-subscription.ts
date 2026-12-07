import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { pushSubscriptionSchema } from "@/shared/me";

function keyBytes(base64Url: string) {
  const base64 = base64Url
    .replaceAll("-", "+")
    .replaceAll("_", "/")
    .padEnd(Math.ceil(base64Url.length / 4) * 4, "=");

  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

export function isPushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

/** Asks permission, subscribes this device with the server's VAPID key and registers it. */
export async function subscribeToPush(vapidPublicKey: string) {
  const permission = await Notification.requestPermission();

  if (permission !== "granted") {
    throw new Error("Les notifications sont bloquées dans les réglages du navigateur.");
  }

  const registration = await navigator.serviceWorker.register("/sw.js");

  const ready = await navigator.serviceWorker.ready;

  const subscription =
    (await ready.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(vapidPublicKey),
    }));

  const parsed = pushSubscriptionSchema.parse(subscription.toJSON());

  await call(api.api.me["push-subscriptions"].$post({ json: parsed }));
}
