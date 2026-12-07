import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";

import { canAdminister, isTeam } from "../../shared/roles";
import type { AppEnv } from "./app-env";
import { requireViewer } from "./viewer";

/** Staff, référents and the admin. */
export function requireTeam(c: Context<AppEnv>) {
  const viewer = requireViewer(c);

  if (!isTeam(viewer.roles)) {
    throw new HTTPException(403, { message: "Réservé à l’équipe." });
  }

  return viewer;
}

/** Staff and the admin, who edit the school's data. */
export function requireAdministrator(c: Context<AppEnv>) {
  const viewer = requireViewer(c);

  if (!canAdminister(viewer.roles)) {
    throw new HTTPException(403, { message: "Réservé au staff et à l’admin." });
  }

  return viewer;
}

export function requireAdmin(c: Context<AppEnv>) {
  const viewer = requireViewer(c);

  if (!viewer.roles.includes("admin")) {
    throw new HTTPException(403, { message: "Réservé à l’admin." });
  }

  return viewer;
}
