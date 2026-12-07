import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import { requireAdministrator } from "../../lib/require-team";
import { validate } from "../../lib/validate";
import { archiveSummary, archiveYear } from "./archive-year";

const confirmSchema = z.object({ confirmation: z.string() });

export const teamArchiveRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    requireAdministrator(c);

    return c.json(await archiveSummary(c.get("db")));
  })
  .post("/", validate("json", confirmSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");

    const summary = await archiveSummary(db);

    // The staff types the year's label, so a stray click cannot archive.
    if (summary.yearLabel === null || c.req.valid("json").confirmation !== summary.yearLabel) {
      throw new HTTPException(400, { message: "Tapez le nom de l’année pour confirmer." });
    }

    await archiveYear(c.env, db);

    await audit(db, viewer.id, {
      action: "year.archive",
      targetType: "school_year",
      after: summary,
    });

    return c.json(summary);
  });
