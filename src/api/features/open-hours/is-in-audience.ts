import type { Level, Track } from "../../../shared/levels";
import type { OpenHourAudience } from "../../../shared/open-hours";

type Student = { level: Level | null; track: Track | null; classId: string | null };

type AudienceChapter = { level: Level; track: Track | null };

export type ResolvedAudience = Omit<OpenHourAudience, "chapterIds"> & {
  chapters: ReadonlyArray<AudienceChapter>;
  /** A subject taught in one voie only reaches that voie. */
  subjectTrack: Track | null;
};

/** Every filter the teacher set must match; a filter left empty lets everyone in. */
export function isInAudience(student: Student, audience: ResolvedAudience) {
  const { level, track, classId } = student;

  if (level === null || level === "alumni") {
    return false;
  }

  if (audience.subjectTrack !== null && track !== audience.subjectTrack) {
    return false;
  }

  if (audience.levels.length > 0 && !audience.levels.some((candidate) => candidate === level)) {
    return false;
  }

  if (audience.tracks.length > 0 && (track === null || !audience.tracks.includes(track))) {
    return false;
  }

  if (audience.classIds.length > 0 && (classId === null || !audience.classIds.includes(classId))) {
    return false;
  }

  return (
    audience.chapters.length === 0 ||
    audience.chapters.some(
      (chapter) => chapter.level === level && (chapter.track === null || chapter.track === track),
    )
  );
}
