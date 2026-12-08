import type { ROLES } from "./db/column-values";
import { TUTORING_ROLES } from "./db/column-values";

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS = {
  admin: "Admin",
  staff: "Staff",
  referent: "Référent",
  teacher: "Prof",
  tutor: "Tuteur",
  student: "Élève",
} satisfies Record<Role, string>;

/** Staff, référents and the admin: they see everything. */
export function isTeam(roles: ReadonlyArray<Role>) {
  return roles.some((role) => role === "admin" || role === "staff" || role === "referent");
}

/** Staff and the admin: they edit the school's data (programmes, classes, calendar, rooms, settings). */
export function canAdminister(roles: ReadonlyArray<Role>) {
  return roles.some((role) => role === "admin" || role === "staff");
}

/** Tutors and teachers: both take requests, give lessons and run groups. */
export function canTutor(roles: ReadonlyArray<Role>) {
  return roles.some((role) => TUTORING_ROLES.some((tutoring) => tutoring === role));
}

/** Any team member sets élève, tuteur and prof; only the admin hands out or takes back a team role. */
export function canChangeRole(viewerRoles: ReadonlyArray<Role>, role: Role) {
  return (
    role === "student" || role === "tutor" || role === "teacher" || viewerRoles.includes("admin")
  );
}
