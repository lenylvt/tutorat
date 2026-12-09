import { z } from "zod";

import { monlyceeAddressSchema } from "./auth";

/** A path on this site: "//host" and "/\host" are read by browsers as another site. */
export const callbackPathSchema = z.string().regex(/^\/(?![/\\])/u);

export const magicLinkRequestSchema = z.object({
  // What the person typed; parsed to their monlycee.net address.
  identifiant: monlyceeAddressSchema,
  callbackPath: callbackPathSchema.optional(),
});
