import { parseResponse } from "hono/client";
import { z } from "zod";

/** Awaits a typed API call and returns its data; a non-2xx answer throws. */
export const call = parseResponse;

const apiErrorSchema = z.object({
  detail: z.object({ data: z.object({ error: z.object({ message: z.string() }) }) }),
});

const plainErrorSchema = z.object({ message: z.string() });

/** The message to show for a failed call: the API's own words when it sent some. */
export function errorMessage(error: unknown) {
  const apiError = apiErrorSchema.safeParse(error);

  if (apiError.success) {
    return apiError.data.detail.data.error.message;
  }

  const plain = plainErrorSchema.safeParse(error);

  return plain.success && plain.data.message !== ""
    ? plain.data.message
    : "Une erreur est survenue.";
}
