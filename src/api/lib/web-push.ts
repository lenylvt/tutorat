import { base64UrlToBytes, bytesToBase64Url } from "./base64-url";
import { encryptPushPayload } from "./push-encryption";

type Subscription = { endpoint: string; p256dh: string; auth: string };

/** What the phone shows, and what the app needs once it is tapped. */
export type PushNotice = {
  id: string;
  title: string;
  body: string;
  link: string;
  unreadCount: number;
};

function textToBase64Url(text: string) {
  return bytesToBase64Url(new TextEncoder().encode(text));
}

async function vapidKey(env: Env) {
  const publicKey = base64UrlToBytes(env.VAPID_PUBLIC_KEY);

  return crypto.subtle.importKey(
    "jwk",
    {
      kty: "EC",
      crv: "P-256",
      x: bytesToBase64Url(publicKey.slice(1, 33)),
      y: bytesToBase64Url(publicKey.slice(33, 65)),
      d: env.VAPID_PRIVATE_KEY,
    },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
}

async function vapidToken(env: Env, endpoint: string) {
  const header = textToBase64Url(JSON.stringify({ typ: "JWT", alg: "ES256" }));

  const claims = textToBase64Url(
    JSON.stringify({
      aud: new URL(endpoint).origin,
      exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
      sub: env.VAPID_SUBJECT,
    }),
  );

  const unsigned = `${header}.${claims}`;

  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    await vapidKey(env),
    new TextEncoder().encode(unsigned),
  );

  return `${unsigned}.${bytesToBase64Url(new Uint8Array(signature))}`;
}

/**
 * A Declarative Web Push message (W3C Push API): Safari shows it even when the service worker does
 * not run, and every browser's service worker reads the same JSON. The app badge rides in `data`:
 * Safari crashed on the top-level `app_badge` member (WebKit bug 297907).
 */
function declarativeMessage(env: Env, notice: PushNotice) {
  const link = new URL(notice.link, env.APP_URL);

  return JSON.stringify({
    web_push: 8030,
    notification: {
      title: notice.title,
      // One aes128gcm record holds 4 KB: a long body is cut rather than refused.
      body: notice.body.length > 1000 ? `${notice.body.slice(0, 999)}…` : notice.body,
      navigate: link.href,
      lang: "fr-FR",
      dir: "ltr",
      tag: notice.id,
      data: {
        id: notice.id,
        link: `${link.pathname}${link.search}`,
        unreadCount: notice.unreadCount,
      },
    },
  });
}

/** Sends one notification. Returns "gone" when the browser dropped the subscription, so the caller deletes it. */
export async function sendPush(env: Env, subscription: Subscription, notice: PushNotice) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    return "skipped";
  }

  const response = await fetch(subscription.endpoint, {
    method: "POST",
    headers: {
      Authorization: `vapid t=${await vapidToken(env, subscription.endpoint)}, k=${env.VAPID_PUBLIC_KEY}`,
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: "86400",
      Urgency: "normal",
    },
    body: await encryptPushPayload(declarativeMessage(env, notice), subscription),
  });

  if (response.status === 404 || response.status === 410) {
    return "gone";
  }

  return response.ok ? "sent" : "failed";
}
