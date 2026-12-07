import { Hono } from "hono";

import { broadcastSchema } from "../../../shared/team/people";
import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import { inBackground } from "../../lib/in-background";
import { requireTeam } from "../../lib/require-team";
import { validate } from "../../lib/validate";
import { notify } from "../notifications/notify";
import { loadPeopleDirectory } from "./people-directory";

/** "Toutes les 1re 3", "tous les tuteurs de maths": recipients chosen by filter, each empty filter meaning all. */
export const teamBroadcastRoutes = new Hono<AppEnv>().post(
  "/",
  validate("json", broadcastSchema),
  async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");
    const { filter, title, body, isDryRun } = c.req.valid("json");

    const recipients = (await loadPeopleDirectory(db)).filter(
      (person) =>
        (filter.roles.length === 0 || person.roles.some((role) => filter.roles.includes(role))) &&
        (filter.levels.length === 0 ||
          (person.level !== null && filter.levels.includes(person.level))) &&
        (filter.classIds.length === 0 ||
          (person.classId !== null && filter.classIds.includes(person.classId))) &&
        (filter.subjectIds.length === 0 ||
          person.subjectIds.some((id) => filter.subjectIds.includes(id))),
    );

    if (!isDryRun) {
      inBackground(
        c,
        notify(
          c.env,
          db,
          recipients.map((person) => person.id),
          "team_broadcast",
          { title, body },
        ),
      );

      await audit(db, viewer.id, {
        action: "broadcast.send",
        targetType: "user",
        after: { filter, title, recipients: recipients.length },
      });
    }

    return c.json({
      count: recipients.length,
      sample: recipients.slice(0, 8).map((person) => person.name),
    });
  },
);
