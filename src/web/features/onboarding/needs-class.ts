import type { Level } from "@/shared/levels";
import type { Role } from "@/shared/roles";

type ClassHolder = { classId: string | null; level: Level | null; roles: ReadonlyArray<Role> };

/**
 * A student or tutor of the lycée still to give their class, as on a first visit or after the
 * year is archived and levels move up. Former students and teachers have none to give. The page
 * guard and the first visit's steps both read this, so neither sends the person in a loop.
 */
export function needsClass({ classId, level, roles }: ClassHolder) {
  return (
    classId === null &&
    level !== "alumni" &&
    !roles.includes("teacher") &&
    roles.some((role) => role === "student" || role === "tutor")
  );
}
