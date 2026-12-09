import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";

import { ACT_FOR_HEADER, ACT_FOR_QUERY, findActForRoute } from "../../shared/team/act-for";
import { isTeam } from "../../shared/roles";
import type { AppEnv } from "./app-env";
import { loadViewer } from "./viewer";

// Reads the team member's app needs while acting: the person's pages, the school, the live channel.
function isReadOnly(method: string) {
  return method === "GET" || method === "HEAD";
}

function requestedTarget(c: Context<AppEnv>) {
  const header = c.req.header(ACT_FOR_HEADER);

  if (header !== undefined && header !== "") {
    return header;
  }

  // A WebSocket cannot carry headers: the live channel takes the person in its URL.
  return c.req.path === "/api/live" ? (c.req.query(ACT_FOR_QUERY) ?? null) : null;
}

/**
 * Lets a team member act for a student, tutor or teacher: from here on the request runs as that
 * person, with the team member kept as `actor` for the journal and the rules the team may bypass.
 */
export async function startActingFor(c: Context<AppEnv>) {
  const targetId = requestedTarget(c);

  if (targetId === null) {
    return;
  }

  const actor = c.get("viewer");

  if (!actor || !isTeam(actor.roles)) {
    throw new HTTPException(403, { message: "Seule l’équipe agit pour quelqu’un." });
  }

  const target = await loadViewer(c.get("db"), targetId);

  if (!target) {
    throw new HTTPException(404, { message: "Cette personne n’existe plus." });
  }

  // The team's own pages stay with the team: acting for a member would hand out their rights.
  if (isTeam(target.roles)) {
    throw new HTTPException(403, {
      message: "On n’agit pas à la place d’un membre de l’équipe.",
    });
  }

  const method = c.req.method;

  if (!isReadOnly(method) && findActForRoute(method, c.req.path) === null) {
    throw new HTTPException(403, {
      message:
        c.req.path.endsWith("/messages") && method === "POST"
          ? "Écrivez depuis votre compte : vos messages sont signés de votre nom."
          : "L’équipe ne fait pas cette action à la place de quelqu’un.",
    });
  }

  c.set("actor", actor);

  c.set("viewer", target);
}

/** Whether a team member is acting for the viewer: the rules that only guide people step aside. */
export function isTeamActing(c: Context<AppEnv>) {
  return c.get("actor") !== null;
}
