import { count, eq, isNull } from "drizzle-orm";

import {
  conversations,
  files,
  groups,
  lessons,
  reports,
  schoolYears,
  users,
} from "../../../shared/db/schema";
import { NEXT_LEVEL } from "../../../shared/levels";
import { LEVELS } from "../../../shared/db/column-values";
import type { Db } from "../../lib/db";

async function total(query: PromiseLike<Array<{ total: number }>>) {
  return (await query)[0]?.total ?? 0;
}

/** What archiving will touch, shown in the confirmation before anything happens. */
export async function archiveSummary(db: Db) {
  const [year] = await db.select().from(schoolYears).where(eq(schoolYears.isCurrent, true));

  return {
    yearLabel: year?.label ?? null,
    files: await total(db.select({ total: count() }).from(files).where(isNull(files.deletedAt))),
    lessons: await total(
      db.select({ total: count() }).from(lessons).where(isNull(lessons.archivedAt)),
    ),
    conversations: await total(
      db.select({ total: count() }).from(conversations).where(isNull(conversations.archivedAt)),
    ),
    reports: await total(
      db.select({ total: count() }).from(reports).where(isNull(reports.archivedAt)),
    ),
    students: Object.fromEntries(
      await Promise.all(
        LEVELS.map(
          async (level) =>
            [
              level,
              await total(db.select({ total: count() }).from(users).where(eq(users.level, level))),
            ] as const,
        ),
      ),
    ),
  };
}

/**
 * End of year: deletes the files from R2, archives lessons, chats and reports (kept for the staff),
 * moves every student up a level and asks their class again at the next visit.
 */
export async function archiveYear(env: Env, db: Db) {
  const now = new Date();

  const stored = await db
    .select({ id: files.id, r2Key: files.r2Key })
    .from(files)
    .where(isNull(files.deletedAt));

  for (let start = 0; start < stored.length; start += 500) {
    const batch = stored.slice(start, start + 500);

    await env.FILES.delete(batch.map((file) => file.r2Key));
  }

  await db.update(files).set({ deletedAt: now }).where(isNull(files.deletedAt));

  await db.update(lessons).set({ archivedAt: now }).where(isNull(lessons.archivedAt));

  await db.update(conversations).set({ archivedAt: now }).where(isNull(conversations.archivedAt));

  await db.update(reports).set({ archivedAt: now }).where(isNull(reports.archivedAt));

  await db.update(groups).set({ archivedAt: now }).where(isNull(groups.archivedAt));

  // Highest level first, so a student is promoted once.
  for (const level of ["tle", "1re", "2nde"] as const) {
    if (level === "tle") {
      await db.update(users).set({ tutorStatus: "none" }).where(eq(users.level, level));
    }

    await db
      .update(users)
      .set({ level: NEXT_LEVEL[level], classId: null })
      .where(eq(users.level, level));
  }

  await db
    .update(schoolYears)
    .set({ archivedAt: now, isCurrent: false })
    .where(eq(schoolYears.isCurrent, true));
}
