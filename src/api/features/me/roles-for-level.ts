import type { Level } from "../../../shared/levels";
import type { Features } from "../../../shared/settings";

/** Terminales tutor secondes and premières; the other combinations are features the staff switches on. */
export function rolesForLevel(level: Level, features: Features, wantsToTutor: boolean) {
  return {
    isStudent:
      level === "2nde" || level === "1re" || (level === "tle" && features.finalYearStudents),
    isTutor: wantsToTutor && (level === "tle" || (level === "1re" && features.firstYearTutors)),
  };
}
