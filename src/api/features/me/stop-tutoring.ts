import { and, eq, gt } from "drizzle-orm";

import { requests, userRoles, users } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";

/**
 * Takes the tutor role away. Chapters and availability stay, so becoming a tutor again restores
 * them; lessons already planned are kept. Requests waiting on this tutor alone lose their
 * exclusivity, and the scheduler shows them to every matching tutor on its next run.
 */
export async function stopTutoring(db: Db, tutorId: string) {
  const now = new Date();

  await db.update(users).set({ tutorStatus: "none" }).where(eq(users.id, tutorId));

  await db.delete(userRoles).where(and(eq(userRoles.userId, tutorId), eq(userRoles.role, "tutor")));

  await db
    .update(requests)
    .set({ exclusiveUntil: now })
    .where(
      and(
        eq(requests.status, "open"),
        eq(requests.targetTutorId, tutorId),
        gt(requests.exclusiveUntil, now),
      ),
    );
}
