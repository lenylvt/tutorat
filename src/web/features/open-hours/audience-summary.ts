import { LEVEL_LABELS, TRACK_LABELS, hasTrack } from "@/shared/levels";
import type { Level } from "@/shared/levels";
import { OPEN_HOUR_LEVELS } from "@/shared/open-hours";
import type { OpenHourAudience } from "@/shared/open-hours";

type SchoolNames = {
  classes: ReadonlyArray<{ id: string; name: string; level: Level }>;
  chapters: ReadonlyArray<{ id: string; title: string }>;
};

/**
 * Who an Open Hour is shown to, in one line, level by level as the server lets them in: a class
 * stands for its own level, a voie narrows the levels that have one. "2nde 2, Première
 * technologique · Fonctions".
 */
export function audienceSummary(audience: OpenHourAudience, school: SchoolNames) {
  const { levels, tracks, classIds, chapterIds } = audience;
  const chosenClasses = school.classes.filter((schoolClass) => classIds.includes(schoolClass.id));

  const chapters = school.chapters
    .filter((chapter) => chapterIds.includes(chapter.id))
    .map((chapter) => chapter.title)
    .join(", ");

  const withChapters = (who: string) => (chapters === "" ? who : `${who} · ${chapters}`);

  if (levels.length === 0 && tracks.length === 0 && chosenClasses.length === 0) {
    return withChapters("Tous les élèves");
  }

  const parts = OPEN_HOUR_LEVELS.flatMap((level) => {
    const own = chosenClasses.filter((schoolClass) => schoolClass.level === level);

    if (own.length > 0) {
      return [own.map((schoolClass) => schoolClass.name).join(", ")];
    }

    const isNamed = levels.includes(level);

    if ((levels.length > 0 && !isNamed) || (levels.length === 0 && chosenClasses.length > 0)) {
      return [];
    }

    if (tracks.length === 0) {
      return [LEVEL_LABELS[level]];
    }

    if (!hasTrack(level)) {
      return isNamed ? [LEVEL_LABELS[level]] : [];
    }

    const voies = tracks.map((track) => TRACK_LABELS[track].toLowerCase()).join(" ou ");

    return [`${LEVEL_LABELS[level]} ${voies}`];
  });

  const who = parts.length === 0 ? "Aucun élève" : parts.join(", ");
  const isSingleClass = parts.length === 1 && chosenClasses.length === 1;

  return withChapters(isSingleClass ? `${who} uniquement` : who);
}
