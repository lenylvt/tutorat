import { and, eq, gte } from "drizzle-orm";
import type { Context } from "hono";

import { notifications } from "../../../shared/db/schema";
import { findActForRoute } from "../../../shared/team/act-for";
import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import { inBackground } from "../../lib/in-background";
import { notify } from "../notifications/notify";

// Ten toggles of the dispos grid make one notification, not ten.
const QUIET_MINUTES = 10;

/**
 * After a write the team made for someone: the journal says who did it for whom, and the person,
 * who did not tap anything, is told what changed.
 */
export async function recordActFor(c: Context<AppEnv>) {
  const actor = c.get("actor");
  const person = c.get("viewer");
  const method = c.req.method;

  if (!actor || !person || method === "GET" || method === "HEAD" || c.res.status >= 400) {
    return;
  }

  const route = findActForRoute(method, c.req.path);

  if (route === null) {
    return;
  }

  const db = c.get("db");

  await audit(db, actor.id, {
    action: "act_for",
    targetType: "user",
    targetId: person.id,
    after: { action: route.summary, method, path: c.req.path },
  });

  if (route.summary === null) {
    return;
  }

  const title = `L’équipe a ${route.summary}`;

  const [recent] = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(
      and(
        eq(notifications.userId, person.id),
        eq(notifications.title, title),
        gte(notifications.createdAt, new Date(Date.now() - QUIET_MINUTES * 60_000)),
      ),
    )
    .limit(1);

  if (recent) {
    return;
  }

  inBackground(
    c,
    notify(c.env, db, [person.id], "team_broadcast", {
      title,
      body: `Par ${actor.name}. Écrivez à l’équipe si quelque chose ne va pas.`,
      link: route.link,
    }),
  );
}
