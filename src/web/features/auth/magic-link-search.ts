import { z } from "zod";

import { callbackPathSchema } from "@/shared/session";

/** The e-mailed link: its one-time token, and where to go once signed in. */
export const magicLinkSearchSchema = z.object({
  // Optional so a truncated link still opens the page, which then offers a new code.
  jeton: z.string().optional(),
  retour: callbackPathSchema.optional(),
});
