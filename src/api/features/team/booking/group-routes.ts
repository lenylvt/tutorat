import { Hono } from "hono";

import { groupMemberSchema, groupTutorSchema } from "../../../../shared/team/group-edits";
import type { AppEnv } from "../../../lib/app-env";
import { inBackground } from "../../../lib/in-background";
import { requireTeam } from "../../../lib/require-team";
import { loadSchoolCalendar } from "../../../lib/schedule/school-calendar";
import { validate } from "../../../lib/validate";
import { publishLive } from "../../live/publish-live";
import { addGroupMember, changeGroupTutor } from "./group-changes";

/** What only the team does to groups: another tutor, a student added without an invitation. */
export const teamGroupRoutes = new Hono<AppEnv>()
  .put("/:id/tutor", validate("json", groupTutorSchema), async (c) => {
    const actor = requireTeam(c);
    const db = c.get("db");

    const afterResponse = await changeGroupTutor(
      c.env,
      db,
      await loadSchoolCalendar(db),
      actor,
      c.req.param("id"),
      c.req.valid("json").tutorId,
    );

    inBackground(c, afterResponse());

    inBackground(c, publishLive(c.env, [actor.id], ["team", "groups"]));

    return c.body(null, 204);
  })
  .post("/:id/members", validate("json", groupMemberSchema), async (c) => {
    const actor = requireTeam(c);

    const afterResponse = await addGroupMember(
      c.env,
      c.get("db"),
      actor,
      c.req.param("id"),
      c.req.valid("json").studentId,
    );

    inBackground(c, afterResponse());

    inBackground(c, publishLive(c.env, [actor.id], ["team", "groups"]));

    return c.body(null, 204);
  });
