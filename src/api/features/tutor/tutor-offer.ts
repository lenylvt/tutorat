import { and, eq, inArray } from "drizzle-orm";
import type { z } from "zod";

import { availabilities, chapters, tutorChapters, tutorSubjects } from "../../../shared/db/schema";
import type { availabilitySlotSchema } from "../../../shared/tutor";
import type { Db } from "../../lib/db";

type AvailabilitySlot = z.infer<typeof availabilitySlotSchema>;

/** The chapters a tutor masters, replaced as a whole; their subjects follow. */
export async function replaceTutorChapters(db: Db, tutorId: string, chapterIds: Array<string>) {
  await db.delete(tutorChapters).where(eq(tutorChapters.tutorId, tutorId));

  await db.delete(tutorSubjects).where(eq(tutorSubjects.tutorId, tutorId));

  // D1 caps bound parameters per statement, so the inserts go in small batches.
  for (let start = 0; start < chapterIds.length; start += 40) {
    const known = await db
      .select({ id: chapters.id, subjectId: chapters.subjectId })
      .from(chapters)
      .where(inArray(chapters.id, chapterIds.slice(start, start + 40)));

    if (known.length > 0) {
      await db
        .insert(tutorChapters)
        .values(known.map((chapter) => ({ tutorId, chapterId: chapter.id })));

      await db
        .insert(tutorSubjects)
        .values(known.map((chapter) => ({ tutorId, subjectId: chapter.subjectId })))
        .onConflictDoNothing();
    }
  }
}

/** Gives one chapter to a tutor; false when the chapter does not exist. */
export async function addTutorChapter(db: Db, tutorId: string, chapterId: string) {
  const [chapter] = await db
    .select({ subjectId: chapters.subjectId })
    .from(chapters)
    .where(eq(chapters.id, chapterId));

  if (!chapter) {
    return false;
  }

  await db.insert(tutorChapters).values({ tutorId, chapterId }).onConflictDoNothing();

  await db
    .insert(tutorSubjects)
    .values({ tutorId, subjectId: chapter.subjectId })
    .onConflictDoNothing();

  return true;
}

/** Takes one chapter from a tutor, and the subject too once no chapter of it is left. */
export async function removeTutorChapter(db: Db, tutorId: string, chapterId: string) {
  const [chapter] = await db
    .select({ subjectId: chapters.subjectId })
    .from(chapters)
    .where(eq(chapters.id, chapterId));

  await db
    .delete(tutorChapters)
    .where(and(eq(tutorChapters.tutorId, tutorId), eq(tutorChapters.chapterId, chapterId)));

  if (!chapter) {
    return;
  }

  const [remaining] = await db
    .select({ id: chapters.id })
    .from(tutorChapters)
    .innerJoin(chapters, eq(chapters.id, tutorChapters.chapterId))
    .where(and(eq(tutorChapters.tutorId, tutorId), eq(chapters.subjectId, chapter.subjectId)))
    .limit(1);

  if (!remaining) {
    await db
      .delete(tutorSubjects)
      .where(
        and(eq(tutorSubjects.tutorId, tutorId), eq(tutorSubjects.subjectId, chapter.subjectId)),
      );
  }
}

/** A tutor's weekly free periods, replaced as a whole. */
export async function replaceAvailabilities(
  db: Db,
  tutorId: string,
  slots: ReadonlyArray<AvailabilitySlot>,
) {
  await db.delete(availabilities).where(eq(availabilities.tutorId, tutorId));

  for (let start = 0; start < slots.length; start += 20) {
    await db
      .insert(availabilities)
      .values(slots.slice(start, start + 20).map((slot) => ({ tutorId, ...slot })))
      .onConflictDoNothing();
  }
}
