import { hasTrack } from "../../../shared/levels";
import type { Level, Track } from "../../../shared/levels";
import type { OpenHourAudience } from "../../../shared/open-hours";

type Student = { level: Level | null; track: Track | null; classId: string | null };

type AudienceChapter = { level: Level; track: Track | null };

export type ResolvedAudience = {
  levels: Readonly<OpenHourAudience["levels"]>;
  tracks: Readonly<OpenHourAudience["tracks"]>;
  /** The classes chosen, with their level: a class narrows its own level only. */
  classes: ReadonlyArray<{ id: string; level: Level }>;
  chapters: ReadonlyArray<AudienceChapter>;
  /** A subject taught in one voie only reaches that voie. */
  subjectTrack: Track | null;
};

/**
 * Whether the student's level is let in. Classes and voies narrow only the levels they belong
 * to: Seconde, Première and 2nde 2 is 2nde 2 and every Première; Seconde, Première and
 * Technologique is every Seconde and the technological Premières. A level reached by none of the
 * lists is in only when nothing was chosen at all.
 */
function isLevelLetIn(student: Student & { level: Level }, audience: ResolvedAudience) {
  const { level, track, classId } = student;
  const ownClasses = audience.classes.filter((schoolClass) => schoolClass.level === level);

  // Classes chosen at this level name exactly who comes from it.
  if (ownClasses.length > 0) {
    return ownClasses.some((schoolClass) => schoolClass.id === classId);
  }

  const isNamed = audience.levels.some((candidate) => candidate === level);

  if (audience.levels.length > 0 && !isNamed) {
    return false;
  }

  // Only classes chosen, at other levels: this level was not asked for.
  if (audience.levels.length === 0 && audience.classes.length > 0) {
    return false;
  }

  if (audience.tracks.length === 0) {
    return true;
  }

  // Voies narrow the levels that have them; a level without voie is in only when named.
  return hasTrack(level) ? track !== null && audience.tracks.includes(track) : isNamed;
}

/** Every filter the teacher set must match; a filter left empty lets everyone in. */
export function isInAudience(student: Student, audience: ResolvedAudience) {
  const { level, track } = student;

  if (level === null || level === "alumni") {
    return false;
  }

  if (audience.subjectTrack !== null && track !== audience.subjectTrack) {
    return false;
  }

  if (!isLevelLetIn({ ...student, level }, audience)) {
    return false;
  }

  return (
    audience.chapters.length === 0 ||
    audience.chapters.some(
      (chapter) => chapter.level === level && (chapter.track === null || chapter.track === track),
    )
  );
}
