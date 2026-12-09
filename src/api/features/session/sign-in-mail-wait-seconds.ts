import { and, desc, eq, gt } from "drizzle-orm";

import { verifications } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";

/** How long an address waits before it can be sent another sign-in mail. */
const RESEND_WAIT_MS = 20 * 1000;

/**
 * Seconds left before this address can be sent another sign-in mail, 0 when it can now: without a
 * wait, anyone could flood a student's inbox and wear down the sending domain's reputation. Short
 * enough that someone whose mail is slow can ask again almost at once. Better Auth stores each
 * code under `sign-in-otp-<address>`, created again at each send.
 */
export async function signInMailWaitSeconds(db: Db, email: string) {
  const now = Date.now();

  const [recent] = await db
    .select({ createdAt: verifications.createdAt })
    .from(verifications)
    .where(
      and(
        eq(verifications.identifier, `sign-in-otp-${email.toLowerCase()}`),
        gt(verifications.createdAt, new Date(now - RESEND_WAIT_MS)),
      ),
    )
    .orderBy(desc(verifications.createdAt))
    .limit(1);

  return recent === undefined
    ? 0
    : Math.max(1, Math.ceil((recent.createdAt.getTime() + RESEND_WAIT_MS - now) / 1000));
}
