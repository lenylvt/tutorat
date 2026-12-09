import { eq } from "drizzle-orm";

import { TRACKS } from "../../../shared/db/column-values";
import { chapters, classes, lessons, openHourAudiences, subjects } from "../../../shared/db/schema";
import { OPEN_HOUR_LEVELS } from "../../../shared/open-hours";
import type { OpenHourAudience } from "../../../shared/open-hours";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";
import type { ResolvedAudience } from "./is-in-audience";

/** Each Open Hour's filters, as the teacher set them and resolved for matching students. */
export async function loadAudiences(db: Db, lessonIds: ReadonlyArray<string>) {
  const audiences = new Map<string, { set: OpenHourAudience; resolved: ResolvedAudience }>();

  if (lessonIds.length === 0) {
    return audiences;
  }

  const [rows, subjectTracks] = await Promise.all([
    db.select().from(openHourAudiences).where(inList(openHourAudiences.lessonId, lessonIds)),
    db
      .select({ lessonId: lessons.id, track: subjects.track })
      .from(lessons)
      .innerJoin(subjects, eq(subjects.id, lessons.subjectId))
      .where(inList(lessons.id, lessonIds)),
  ]);

  const chapterIds = rows.flatMap((row) => (row.kind === "chapter" ? [row.value] : []));
  const classIds = rows.flatMap((row) => (row.kind === "class" ? [row.value] : []));

  const classRows =
    classIds.length > 0
      ? await db
          .select({ id: classes.id, level: classes.level })
          .from(classes)
          .where(inList(classes.id, classIds))
      : [];

  const chapterRows =
    chapterIds.length > 0
      ? await db
          .select({ id: chapters.id, level: chapters.level, track: chapters.track })
          .from(chapters)
          .where(inList(chapters.id, chapterIds))
      : [];

  for (const lessonId of lessonIds) {
    const own = rows.filter((row) => row.lessonId === lessonId);

    const valuesOf = (kind: (typeof rows)[number]["kind"]) =>
      own.flatMap((row) => (row.kind === kind ? [row.value] : []));

    const set = {
      levels: OPEN_HOUR_LEVELS.filter((level) => valuesOf("level").includes(level)),
      tracks: TRACKS.filter((track) => valuesOf("track").includes(track)),
      classIds: valuesOf("class"),
      chapterIds: valuesOf("chapter"),
    } satisfies OpenHourAudience;

    audiences.set(lessonId, {
      set,
      resolved: {
        levels: set.levels,
        tracks: set.tracks,
        classes: classRows.filter((schoolClass) => set.classIds.includes(schoolClass.id)),
        chapters: chapterRows.filter((chapter) => set.chapterIds.includes(chapter.id)),
        subjectTrack: subjectTracks.find((row) => row.lessonId === lessonId)?.track ?? null,
      },
    });
  }

  return audiences;
}
