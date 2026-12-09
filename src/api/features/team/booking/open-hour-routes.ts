import { Hono } from "hono";

import { openHourEditSchema } from "../../../../shared/team/open-hour-edit";
import type { AppEnv } from "../../../lib/app-env";
import { inBackground } from "../../../lib/in-background";
import { requireTeam } from "../../../lib/require-team";
import { validate } from "../../../lib/validate";
import { publishLive } from "../../live/publish-live";
import { editOpenHour } from "./edit-open-hour";

/** Places, message and audience of a teacher's Open Hour, changed by the team. */
export const teamOpenHourRoutes = new Hono<AppEnv>().put(
  "/:id",
  validate("json", openHourEditSchema),
  async (c) => {
    const actor = requireTeam(c);

    await editOpenHour(c.get("db"), actor, c.req.param("id"), c.req.valid("json"));

    inBackground(c, publishLive(c.env, [actor.id], ["team", "open-hours", "lessons"]));

    return c.body(null, 204);
  },
);
