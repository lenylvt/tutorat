import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";

import { lessons, openHourAudiences, openHours } from "../../../../shared/db/schema";
import type { openHourEditSchema } from "../../../../shared/team/open-hour-edit";
import { audit } from "../../../lib/audit";
import type { Db } from "../../../lib/db";
import type { Viewer } from "../../../lib/viewer";

// Rows × 3 columns stay under D1's 100 bound parameters.
const AUDIENCE_ROWS = 30;

/** Changes an Open Hour's places, message and audience; seats already taken stay taken. */
export async function editOpenHour(
  db: Db,
  actor: Viewer,
  lessonId: string,
  edit: z.infer<typeof openHourEditSchema>,
) {
  const [openHour] = await db.select().from(openHours).where(eq(openHours.lessonId, lessonId));

  if (!openHour) {
    throw new HTTPException(404, { message: "Open Hour introuvable." });
  }

  await db
    .update(openHours)
    .set({
      capacity: edit.capacity,
      description: edit.description === "" ? null : edit.description,
    })
    .where(eq(openHours.lessonId, lessonId));

  const { levels, tracks, classIds, chapterIds } = edit.audience;

  const audience = [
    ...levels.map((value) => ({ kind: "level" as const, value })),
    ...tracks.map((value) => ({ kind: "track" as const, value })),
    ...[...new Set(classIds)].map((value) => ({ kind: "class" as const, value })),
    ...[...new Set(chapterIds)].map((value) => ({ kind: "chapter" as const, value })),
  ];

  await db.delete(openHourAudiences).where(eq(openHourAudiences.lessonId, lessonId));

  for (let start = 0; start < audience.length; start += AUDIENCE_ROWS) {
    await db
      .insert(openHourAudiences)
      .values(audience.slice(start, start + AUDIENCE_ROWS).map((row) => ({ lessonId, ...row })));
  }

  // A single chapter names the lesson, as when the teacher creates it.
  await db
    .update(lessons)
    .set({ chapterId: chapterIds.length === 1 ? (chapterIds[0] ?? null) : null })
    .where(eq(lessons.id, lessonId));

  await audit(db, actor.id, {
    action: "open_hour.update",
    targetType: "lesson",
    targetId: lessonId,
    before: openHour,
    after: edit,
  });
}
