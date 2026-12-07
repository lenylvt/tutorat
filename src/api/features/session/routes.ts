import { count, eq } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { MONLYCEE_DOMAIN } from "../../../shared/auth";
import { allowedIdentifiants, userRoles, users } from "../../../shared/db/schema";
import { magicLinkRequestSchema } from "../../../shared/session";
import type { AppEnv } from "../../lib/app-env";
import { authFor } from "../../lib/auth";
import { optionalEnv } from "../../lib/optional-env";
import { getFeatures, getSettings } from "../../lib/settings";
import { validate } from "../../lib/validate";
import { loadViewer } from "../../lib/viewer";
import type { Db } from "../../lib/db";

// The first admin: listed in ADMIN_IDENTIFIANTS, or in dev the first person to sign in.
async function grantBootstrapAdmin(db: Db, env: Env, userId: string, identifiant: string) {
  const listed = (optionalEnv(env).ADMIN_IDENTIFIANTS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .includes(identifiant);

  const [admins] = await db
    .select({ total: count() })
    .from(userRoles)
    .where(eq(userRoles.role, "admin"));

  const isFirstInDev = env.DEV_SHOW_MAGIC_LINK === "true" && (admins?.total ?? 0) === 0;

  if (!listed && !isFirstInDev) {
    return false;
  }

  await db.insert(userRoles).values({ userId, role: "admin" }).onConflictDoNothing();

  await db.update(users).set({ role: "admin" }).where(eq(users.id, userId));

  return true;
}

export const sessionRoutes = new Hono<AppEnv>()
  .post("/magic-link", validate("json", magicLinkRequestSchema), async (c) => {
    const { identifiant, callbackPath } = c.req.valid("json");
    const db = c.get("db");

    const settings = await getSettings(db);

    if (settings.isAccessRestricted) {
      const [allowed] = await db
        .select()
        .from(allowedIdentifiants)
        .where(eq(allowedIdentifiants.identifiant, identifiant));

      if (!allowed) {
        throw new HTTPException(403, {
          message: "Cet identifiant n’est pas sur la liste du lycée.",
        });
      }
    }

    let devLink: string | null = null;

    const auth = authFor(c, (url) => {
      devLink = url;
    });

    await auth.api.signInMagicLink({
      body: { email: `${identifiant}@${MONLYCEE_DOMAIN}`, callbackURL: callbackPath ?? "/" },
      headers: c.req.raw.headers,
    });

    return c.json({ devLink: c.env.DEV_SHOW_MAGIC_LINK === "true" ? devLink : null });
  })
  .get("/me", async (c) => {
    const db = c.get("db");
    let viewer = c.get("viewer");

    if (viewer && !viewer.roles.includes("admin")) {
      const isGranted = await grantBootstrapAdmin(db, c.env, viewer.id, viewer.identifiant);

      if (isGranted) {
        viewer = await loadViewer(db, viewer.id);
      }
    }

    return c.json({
      viewer,
      impersonatedBy: c.get("impersonatedBy"),
      features: await getFeatures(db),
      settings: await getSettings(db),
      vapidPublicKey: c.env.VAPID_PUBLIC_KEY,
    });
  });
