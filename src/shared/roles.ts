import type { ROLES } from "./db/schema";

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS = {
  admin: "Admin",
  staff: "Staff",
  referent: "Référent",
  tutor: "Tuteur",
  student: "Élève",
} satisfies Record<Role, string>;

/** Staff, référents and the admin: they see everything. */
export function isTeam(roles: ReadonlyArray<Role>) {
  return roles.some((role) => role === "admin" || role === "staff" || role === "referent");
}

/** Staff and the admin: they edit the school's data. Référents follow, they don't administer. */
export function canAdminister(roles: ReadonlyArray<Role>) {
  return roles.some((role) => role === "admin" || role === "staff");
}
