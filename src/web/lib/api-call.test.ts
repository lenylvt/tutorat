import { DetailedError } from "hono/client";
import { describe, expect, it } from "vite-plus/test";

import { errorMessage, isRetryable } from "./api-call";

function failure(statusCode: number) {
  return new DetailedError(String(statusCode), { statusCode });
}

describe("isRetryable", () => {
  it("retries network failures, server errors and rate limits", () => {
    expect(isRetryable(new TypeError("Failed to fetch"))).toBe(true);
    expect(isRetryable(failure(503))).toBe(true);
    expect(isRetryable(failure(429))).toBe(true);
  });

  it("does not retry what the server refused", () => {
    expect(isRetryable(failure(409))).toBe(false);
    expect(isRetryable(failure(403))).toBe(false);
    expect(isRetryable(failure(400))).toBe(false);
  });
});

describe("errorMessage", () => {
  it("says the network is down instead of the browser's own words", () => {
    expect(errorMessage(new TypeError("Load failed"))).toBe(
      "Pas de connexion. Vérifiez le réseau, puis réessayez.",
    );

    expect(errorMessage(new TypeError("Failed to fetch"))).toBe(
      "Pas de connexion. Vérifiez le réseau, puis réessayez.",
    );
  });

  it("keeps the message of any other error", () => {
    expect(errorMessage(new TypeError("x is undefined"))).toBe("x is undefined");
    expect(errorMessage(new Error("Séance introuvable."))).toBe("Séance introuvable.");
  });
});
