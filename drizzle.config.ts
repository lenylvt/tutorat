import { defineConfig } from "drizzle-kit";

// Copy to the project root when the first feature needs D1 (drizzle-orm, drizzle-zod, drizzle-kit).
// Generate: vpx drizzle-kit generate. Apply: vpx wrangler d1 migrations apply <database_name> --local | --remote.
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/shared/db/schema.ts",
  out: "./migrations",
});
