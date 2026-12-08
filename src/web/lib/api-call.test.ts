import { DetailedError } from "hono/client";
import { describe, expect, it } from "vite-plus/test";

import { isRetryable } from "./api-call";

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
