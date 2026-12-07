import { z } from "zod";

import { signInEmailSchema } from "./auth";

export const magicLinkRequestSchema = z.object({
  email: signInEmailSchema,
  callbackPath: z.string().startsWith("/").optional(),
});
