import { HTTPException } from "hono/http-exception";

import { featureFlags, settings } from "../../shared/db/schema";
import {
  DEFAULT_FEATURES,
  DEFAULT_SETTINGS,
  featuresSchema,
  settingsSchema,
} from "../../shared/settings";
import type { Features } from "../../shared/settings";
import type { Db } from "./db";

export async function getSettings(db: Db) {
  const rows = await db.select().from(settings);

  const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  const parsed = settingsSchema.partial().safeParse(stored);

  if (!parsed.success) {
    return DEFAULT_SETTINGS;
  }

  return { ...DEFAULT_SETTINGS, ...parsed.data };
}

export async function getFeatures(db: Db) {
  const rows = await db.select().from(featureFlags);

  const stored = Object.fromEntries(rows.map((row) => [row.key, row.isEnabled]));
  const parsed = featuresSchema.partial().safeParse(stored);

  if (!parsed.success) {
    return DEFAULT_FEATURES;
  }

  return { ...DEFAULT_FEATURES, ...parsed.data };
}

/** Switched-off features keep their data; only their routes answer 404. */
export async function requireFeature(db: Db, feature: keyof Features) {
  const features = await getFeatures(db);

  if (!features[feature]) {
    throw new HTTPException(404, { message: "Cette fonctionnalité est désactivée." });
  }
}
