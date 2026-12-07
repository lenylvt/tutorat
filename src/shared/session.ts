import { z } from "zod";

import { identifiantSchema } from "./auth";

export const magicLinkRequestSchema = z.object({
  identifiant: identifiantSchema,
  callbackPath: z.string().startsWith("/").optional(),
});
