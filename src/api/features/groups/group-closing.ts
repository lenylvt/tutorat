import { and, eq, gte, notExists } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { parisDate } from "../../../shared/calendar/paris-time";
import { cancellations, groups, lessons, schoolYears } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { generateGroupLessons } from "./generate-lessons";

/** "Fermer le groupe": the coming lessons are cancelled, the history stays. */
export async function closeGroup(db: Db, groupId: string) {
  await db.update(groups).set({ archivedAt: new Date() }).where(eq(groups.id, groupId));

  await db
    .update(lessons)
    .set({ status: "cancelled" })
    .where(
      and(
        eq(lessons.groupId, groupId),
        gte(lessons.date, parisDate(new Date())),
        eq(lessons.status, "scheduled"),
      ),
    );
}

/**
 * Undoes "Fermer le groupe": the coming lessons the closing cancelled come back, not those
 * cancelled one by one (they have a cancellation row), and the next weeks are planned again.
 */
export async function reopenGroup(db: Db, group: typeof groups.$inferSelect) {
  const { archivedAt } = group;

  if (!archivedAt) {
    return;
  }

  // Archiving the year closes every group with it; those belong to that year, not to this one.
  const [laterArchive] = await db
    .select({ id: schoolYears.id })
    .from(schoolYears)
    .where(gte(schoolYears.archivedAt, archivedAt))
    .limit(1);

  if (laterArchive) {
    throw new HTTPException(409, {
      message: "Ce groupe a été fermé avec l’année archivée : créez-en un nouveau.",
    });
  }

  await db.update(groups).set({ archivedAt: null }).where(eq(groups.id, group.id));

  await db
    .update(lessons)
    .set({ status: "scheduled" })
    .where(
      and(
        eq(lessons.groupId, group.id),
        gte(lessons.date, parisDate(new Date())),
        eq(lessons.status, "cancelled"),
        notExists(
          db
            .select({ id: cancellations.id })
            .from(cancellations)
            .where(eq(cancellations.lessonId, lessons.id)),
        ),
      ),
    );

  await generateGroupLessons(db, group.id);
}
