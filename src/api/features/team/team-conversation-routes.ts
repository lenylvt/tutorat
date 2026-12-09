import { inArray } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { users } from "../../../shared/db/schema";
import { teamDirectSchema } from "../../../shared/team/team-direct";
import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import { inBackground } from "../../lib/in-background";
import { requireTeam } from "../../lib/require-team";
import { validate } from "../../lib/validate";
import { findOrCreateDirect } from "../conversations/direct-conversations";
import { notify } from "../notifications/notify";

/** Opens a chat between two people, whether or not they have met; the team can write in it too. */
export const teamConversationRoutes = new Hono<AppEnv>().post(
  "/direct",
  validate("json", teamDirectSchema),
  async (c) => {
    const actor = requireTeam(c);
    const db = c.get("db");
    const { firstId, secondId } = c.req.valid("json");

    const people = await db
      .select({ id: users.id, name: users.name })
      .from(users)
      .where(inArray(users.id, [firstId, secondId]));

    const first = people.find((person) => person.id === firstId);
    const second = people.find((person) => person.id === secondId);

    if (!first || !second) {
      throw new HTTPException(404, { message: "Personne introuvable." });
    }

    const conversationId = await findOrCreateDirect(db, first.id, second.id);

    await audit(db, actor.id, {
      action: "conversation.open_direct",
      targetType: "conversation",
      targetId: conversationId,
      after: { firstId, secondId },
    });

    const link = `/messages/${conversationId}`;

    inBackground(
      c,
      Promise.all([
        notify(c.env, db, [first.id], "chat_request", {
          title: `L’équipe vous met en contact avec ${second.name}`,
          body: "Écrivez-lui dans la conversation.",
          link,
        }),
        notify(c.env, db, [second.id], "chat_request", {
          title: `L’équipe vous met en contact avec ${first.name}`,
          body: "Écrivez-lui dans la conversation.",
          link,
        }),
      ]),
    );

    return c.json({ conversationId }, 201);
  },
);
