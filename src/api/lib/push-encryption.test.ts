import { describe, expect, it } from "vite-plus/test";

import { base64UrlToBytes, bytesToBase64Url } from "./base64-url";
import { encryptPushPayload } from "./push-encryption";

// RFC 8291, section 5 and appendix A: the example message, keys and expected body.
const SENDER_PUBLIC =
  "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";

const SENDER_PRIVATE = "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw";

const RECEIVER_PUBLIC =
  "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";

const AUTH_SECRET = "BTBZMqHH6r4Tts7J_aSIgg";
const SALT = "DGv6ra1nlYgDCS1FRnbzlw";

const EXPECTED_BODY =
  "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27ml" +
  "mlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPT" +
  "pK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN";

async function senderKeys() {
  const point = base64UrlToBytes(SENDER_PUBLIC);

  const jwk = {
    kty: "EC",
    crv: "P-256",
    x: bytesToBase64Url(point.slice(1, 33)),
    y: bytesToBase64Url(point.slice(33, 65)),
  };

  const algorithm = { name: "ECDH", namedCurve: "P-256" };

  return {
    publicKey: await crypto.subtle.importKey("jwk", jwk, algorithm, true, []),
    privateKey: await crypto.subtle.importKey(
      "jwk",
      { ...jwk, d: SENDER_PRIVATE },
      algorithm,
      false,
      ["deriveBits"],
    ),
  };
}

describe("encryptPushPayload", () => {
  it("produces the RFC 8291 example byte for byte", async () => {
    const body = await encryptPushPayload(
      "When I grow up, I want to be a watermelon",
      { p256dh: RECEIVER_PUBLIC, auth: AUTH_SECRET },
      { salt: base64UrlToBytes(SALT), sender: await senderKeys() },
    );

    expect(bytesToBase64Url(body)).toBe(EXPECTED_BODY);
  });

  it("uses a fresh salt and sender key for each message", async () => {
    const keys = { p256dh: RECEIVER_PUBLIC, auth: AUTH_SECRET };

    const first = await encryptPushPayload("Bonjour", keys);

    const second = await encryptPushPayload("Bonjour", keys);

    expect(bytesToBase64Url(first)).not.toBe(bytesToBase64Url(second));
  });
});
