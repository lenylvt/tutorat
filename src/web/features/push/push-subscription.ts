import { pushSubscriptionSchema } from "@/shared/me";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

function keyBytes(base64Url: string) {
  const base64 = base64Url
    .replaceAll("-", "+")
    .replaceAll("_", "/")
    .padEnd(Math.ceil(base64Url.length / 4) * 4, "=");

  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

/** iPhones only have Web Push in the app installed on the home screen, not in a Safari tab. */
export function isPushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export function pushPermission() {
  return isPushSupported() ? Notification.permission : ("unsupported" as const);
}

/**
 * Starts the system prompt. Call it in the tap handler itself, before any await: iOS shows the
 * prompt only during the user's gesture, and refuses it silently a moment later.
 */
export async function askPushPermission() {
  return Notification.requestPermission();
}

async function registerSubscription(vapidPublicKey: string) {
  const registration = await navigator.serviceWorker.register("/sw.js");

  await navigator.serviceWorker.ready;

  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(vapidPublicKey),
    }));

  const parsed = pushSubscriptionSchema.parse(subscription.toJSON());

  await call(api.api.me["push-subscriptions"].$post({ json: parsed }));
}

/** Waits for the prompt started by askPushPermission, then subscribes this device. */
export async function subscribeToPush(
  vapidPublicKey: string,
  asked: Promise<NotificationPermission>,
) {
  if ((await asked) !== "granted") {
    throw new Error(
      "Les notifications sont refusées. Autorisez-les dans les réglages du téléphone.",
    );
  }

  await registerSubscription(vapidPublicKey);
}

/**
 * Already allowed: makes sure this device's subscription exists and belongs to whoever is signed
 * in. A reinstalled app, an expired subscription or a new account on the same phone would
 * otherwise stay silent with no prompt to fix it.
 */
export async function syncPushSubscription(vapidPublicKey: string) {
  if (pushPermission() === "granted" && vapidPublicKey !== "") {
    await registerSubscription(vapidPublicKey);
  }
}
