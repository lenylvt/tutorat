import { LEVEL_LABELS, TRACK_LABELS } from "@/shared/levels";
import type { OpenHourAudience } from "@/shared/open-hours";

type SchoolNames = {
  classes: ReadonlyArray<{ id: string; name: string }>;
  chapters: ReadonlyArray<{ id: string; title: string }>;
};

/** "Seconde, Première · Technologique · Fonctions": who an Open Hour is shown to, in one line. */
export function audienceSummary(audience: OpenHourAudience, school: SchoolNames) {
  const parts = [
    audience.levels.map((level) => LEVEL_LABELS[level]).join(", "),
    audience.tracks.map((track) => TRACK_LABELS[track]).join(", "),
    school.classes
      .filter((schoolClass) => audience.classIds.includes(schoolClass.id))
      .map((schoolClass) => schoolClass.name)
      .join(", "),
    school.chapters
      .filter((chapter) => audience.chapterIds.includes(chapter.id))
      .map((chapter) => chapter.title)
      .join(", "),
  ].filter((part) => part !== "");

  return parts.length === 0 ? "Tous les élèves" : parts.join(" · ");
}
