import { LEVEL_LABELS } from "@/shared/levels";
import type { Level } from "@/shared/levels";
import type { Features } from "@/shared/settings";

type TutoredLevel = "2nde" | "1re" | "tle";

/**
 * The levels a tutor can pick chapters in: the levels that ask for help (terminales only once
 * "Aide aux terminales" is on), never above the tutor's own class.
 */
export function tutoredLevels(tutorLevel: Level | null, features: Features) {
  const asking: ReadonlyArray<TutoredLevel> = features.finalYearStudents
    ? ["2nde", "1re", "tle"]
    : ["2nde", "1re"];

  const ceiling = tutorLevel === "2nde" ? 0 : tutorLevel === "1re" ? 1 : 2;

  return asking.slice(0, ceiling + 1).map((value) => ({ value, label: LEVEL_LABELS[value] }));
}
