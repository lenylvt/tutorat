import { desc, eq, lt } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { auditLog, featureFlags, settings, users } from "../../../shared/db/schema";
import { featuresSchema, settingsSchema } from "../../../shared/settings";
import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import { inBackground } from "../../lib/in-background";
import { requireAdmin, requireAdministrator } from "../../lib/require-team";
import { getFeatures, getSettings } from "../../lib/settings";
import { validate } from "../../lib/validate";
import { applyFeatureRoles } from "./apply-feature-roles";

const journalQuerySchema = z.object({ before: z.coerce.number().int().optional() });

export const teamSettingsRoutes = new Hono<AppEnv>()
  .put("/settings", validate("json", settingsSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");

    const before = await getSettings(db);

    const next = c.req.valid("json");

    for (const [key, value] of Object.entries(next)) {
      await db
        .insert(settings)
        .values({ key, value })
        .onConflictDoUpdate({ target: settings.key, set: { value } });
    }

    await audit(db, viewer.id, {
      action: "settings.update",
      targetType: "settings",
      before,
      after: next,
    });

    return c.body(null, 204);
  })
  .put("/features", validate("json", featuresSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");

    const before = await getFeatures(db);

    const next = c.req.valid("json");

    for (const [key, isEnabled] of Object.entries(next)) {
      await db
        .insert(featureFlags)
        .values({ key, isEnabled })
        .onConflictDoUpdate({ target: featureFlags.key, set: { isEnabled } });
    }

    const { summary, afterResponse } = await applyFeatureRoles(c.env, db, viewer.id, {
      before,
      after: next,
    });

    await audit(db, viewer.id, {
      action: "features.update",
      targetType: "features",
      before,
      after: { ...next, ...summary },
    });

    inBackground(c, afterResponse());

    return c.json(summary);
  })
  .get("/journal", validate("query", journalQuerySchema), async (c) => {
    requireAdmin(c);

    const { before } = c.req.valid("query");

    const rows = await c
      .get("db")
      .select({ entry: auditLog, actorName: users.name })
      .from(auditLog)
      .leftJoin(users, eq(users.id, auditLog.actorId))
      .where(before ? lt(auditLog.createdAt, new Date(before)) : undefined)
      .orderBy(desc(auditLog.createdAt))
      .limit(100);

    return c.json(rows.map((row) => ({ ...row.entry, actorName: row.actorName })));
  });
