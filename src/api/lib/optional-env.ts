import { z } from "zod";

// Secrets that may be absent (the generated Env only lists what .dev.vars declares).
const optionalEnvSchema = z.object({
  ADMIN_IDENTIFIANTS: z.string().optional(),
  R2_ACCOUNT_ID: z.string().min(1).optional(),
  R2_ACCESS_KEY_ID: z.string().min(1).optional(),
  R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
});

export function optionalEnv(env: Env) {
  const parsed = optionalEnvSchema.safeParse(env);

  return parsed.success ? parsed.data : {};
}
