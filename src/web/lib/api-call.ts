import { parseResponse } from "hono/client";
import { z } from "zod";

/** Awaits a typed API call and returns its data; a non-2xx answer throws. */
export const call = parseResponse;

const apiErrorSchema = z.object({
  detail: z.object({ data: z.object({ error: z.object({ message: z.string() }) }) }),
});

const plainErrorSchema = z.object({ message: z.string() });

// What fetch rejects with when the request never reached the server, in Chrome, Safari and Firefox.
const networkFailureSchema = z.object({
  name: z.literal("TypeError"),
  message: z.enum([
    "Failed to fetch",
    "Load failed",
    "NetworkError when attempting to fetch resource.",
  ]),
});

/** Whether the call never reached the server: trying again once the network is back can work. */
export function isNetworkFailure(error: unknown) {
  return networkFailureSchema.safeParse(error).success;
}

/** The message to show for a failed call: the API's own words when it sent some. */
export function errorMessage(error: unknown) {
  const apiError = apiErrorSchema.safeParse(error);

  if (apiError.success) {
    return apiError.data.detail.data.error.message;
  }

  if (isNetworkFailure(error)) {
    return "Pas de connexion. Vérifiez le réseau, puis réessayez.";
  }

  const plain = plainErrorSchema.safeParse(error);

  return plain.success && plain.data.message !== ""
    ? plain.data.message
    : "Une erreur est survenue.";
}

const statusSchema = z.object({ statusCode: z.number().int() });

/**
 * Whether doing the same call again can work: yes after a network failure, a server error or a
 * rate limit; no when the server refused the call itself (invalid, forbidden, changed meanwhile).
 */
export function isRetryable(error: unknown) {
  const response = statusSchema.safeParse(error);

  if (!response.success) {
    return true;
  }

  const { statusCode } = response.data;

  return statusCode >= 500 || statusCode === 408 || statusCode === 429;
}
