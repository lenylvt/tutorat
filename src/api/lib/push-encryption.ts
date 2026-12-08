import { base64UrlToBytes } from "./base64-url";

// RFC 8291: the payload is encrypted for the one browser that subscribed, so the push service
// relaying it reads nothing. One aes128gcm record (RFC 8188) holds a whole notification.
const RECORD_SIZE = 4096;

type SubscriptionKeys = { p256dh: string; auth: string };

/** Fixed salt and sender keys, for checking the output against the RFC's example only. */
type FixedInputs = { salt: Uint8Array; sender: CryptoKeyPair };

function text(value: string) {
  return new TextEncoder().encode(value);
}

function concat(...parts: ReadonlyArray<Uint8Array>) {
  const joined = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;

  for (const part of parts) {
    joined.set(part, offset);

    offset += part.length;
  }

  return joined;
}

async function hkdf(salt: BufferSource, ikm: BufferSource, info: BufferSource, length: number) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);

  return new Uint8Array(
    await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8),
  );
}

async function newSenderKeys() {
  const keys = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, [
    "deriveBits",
  ]);

  if (!("privateKey" in keys)) {
    throw new Error("ECDH generated a single key instead of a pair.");
  }

  return keys;
}

/** The request body of an encrypted push: header (salt, record size, sender key), then the record. */
export async function encryptPushPayload(
  payload: string,
  keys: SubscriptionKeys,
  fixed?: FixedInputs,
) {
  const receiverPublic = base64UrlToBytes(keys.p256dh);
  const authSecret = base64UrlToBytes(keys.auth);
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));

  const sender = fixed?.sender ?? (await newSenderKeys());

  const exported = await crypto.subtle.exportKey("raw", sender.publicKey);

  if (!("byteLength" in exported)) {
    throw new TypeError("A raw export returns bytes.");
  }

  const senderPublic = new Uint8Array(exported);

  const receiverKey = await crypto.subtle.importKey(
    "raw",
    receiverPublic,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );

  // A variable, not a literal: Workers' types spell the member `$public`, the runtime reads `public`.
  const ecdh = { name: "ECDH", public: receiverKey };

  const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits(ecdh, sender.privateKey, 256));

  const ikm = await hkdf(
    authSecret,
    sharedSecret,
    concat(text("WebPush: info\0"), receiverPublic, senderPublic),
    32,
  );

  const contentKey = await crypto.subtle.importKey(
    "raw",
    await hkdf(salt, ikm, text("Content-Encoding: aes128gcm\0"), 16),
    "AES-GCM",
    false,
    ["encrypt"],
  );

  // 0x02 marks the last (and only) record; no padding follows it.
  const record = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: await hkdf(salt, ikm, text("Content-Encoding: nonce\0"), 12) },
      contentKey,
      concat(text(payload), new Uint8Array([2])),
    ),
  );

  const header = new Uint8Array(21);

  header.set(salt);

  new DataView(header.buffer).setUint32(16, RECORD_SIZE);

  header[20] = senderPublic.length;

  return concat(header, senderPublic, record);
}
