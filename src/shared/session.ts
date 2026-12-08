import { z } from "zod";

import { signInEmailSchema } from "./auth";

export const magicLinkRequestSchema = z.object({
  email: signInEmailSchema,
  // A path on this site: "//host" and "/\host" are read by browsers as another site.
  callbackPath: z
    .string()
    .regex(/^\/(?![/\\])/u)
    .optional(),
});
