import { and, eq, gt } from "drizzle-orm";

import { verifications } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";

/** How long an address waits before it can be sent another sign-in mail. */
const RESEND_WAIT_MS = 60 * 1000;

/**
 * Whether a sign-in mail went to this address within the last minute: without a wait, anyone could
 * flood a student's inbox and wear down the sending domain's reputation. Better Auth stores each
 * code under `sign-in-otp-<address>`, created again at each send.
 */
export async function wasSignInMailJustSent(db: Db, email: string) {
  const [recent] = await db
    .select({ id: verifications.id })
    .from(verifications)
    .where(
      and(
        eq(verifications.identifier, `sign-in-otp-${email.toLowerCase()}`),
        gt(verifications.createdAt, new Date(Date.now() - RESEND_WAIT_MS)),
      ),
    )
    .limit(1);

  return recent !== undefined;
}
