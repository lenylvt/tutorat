import { eq } from "drizzle-orm";

import { allowedEmails } from "../../shared/db/schema";
import type { Db } from "./db";
import { getSettings } from "./settings";

/** Whether this address may ask for a sign-in link: anyone, unless access is restricted to the list. */
export async function isEmailAllowed(db: Db, email: string) {
  const settings = await getSettings(db);

  if (!settings.isAccessRestricted) {
    return true;
  }

  const [allowed] = await db
    .select()
    .from(allowedEmails)
    .where(eq(allowedEmails.email, email.toLowerCase()));

  return allowed !== undefined;
}
