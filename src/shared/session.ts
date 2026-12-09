import { z } from "zod";

import { monlyceeAddressSchema } from "./auth";

export const magicLinkRequestSchema = z.object({
  // What the person typed; parsed to their monlycee.net address.
  identifiant: monlyceeAddressSchema,
  // A path on this site: "//host" and "/\host" are read by browsers as another site.
  callbackPath: z
    .string()
    .regex(/^\/(?![/\\])/u)
    .optional(),
});
