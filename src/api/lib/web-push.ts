// Payload-less Web Push: the push only wakes the service worker, which then fetches the latest
// notification from the API. No payload means no RFC 8291 encryption, so WebCrypto alone signs it.

function base64UrlToBytes(value: string) {
  const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));

  return Uint8Array.from(binary, (char) => char.codePointAt(0) ?? 0);
}

function bytesToBase64Url(bytes: Uint8Array) {
  return btoa(String.fromCodePoint(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/u, "");
}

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

/** Wakes one subscription. Returns "gone" when the browser dropped it, so the caller deletes it. */
export async function sendPush(env: Env, endpoint: string) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    return "skipped";
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `vapid t=${await vapidToken(env, endpoint)}, k=${env.VAPID_PUBLIC_KEY}`,
      TTL: "86400",
      Urgency: "normal",
    },
  });

  if (response.status === 404 || response.status === 410) {
    return "gone";
  }

  return response.ok ? "sent" : "failed";
}
