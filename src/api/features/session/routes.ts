import { count, eq } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { userRoles, users } from "../../../shared/db/schema";
import { magicLinkRequestSchema } from "../../../shared/session";
import type { AppEnv } from "../../lib/app-env";
import { NOT_ALLOWED_MESSAGE, SIGN_IN_MINUTES, authFor } from "../../lib/auth";
import { sendMail } from "../../lib/mail";
import { renderMail } from "../../lib/render-mail";
import { isEmailAllowed } from "../../lib/is-email-allowed";
import { optionalEnv } from "../../lib/optional-env";
import { getFeatures, getSettings } from "../../lib/settings";
import { validate } from "../../lib/validate";
import { loadViewer } from "../../lib/viewer";
import type { Db } from "../../lib/db";
import type { Viewer } from "../../lib/viewer";
import { signInMailWaitSeconds } from "./sign-in-mail-wait-seconds";

/** What Better Auth generated for this mail, filled in by the collector callbacks. */
type SignInSecrets = { link?: string; code?: string };

// The first admin: listed in ADMIN_EMAILS, or in dev the first person to sign in.
async function grantBootstrapAdmin(db: Db, env: Env, userId: string, email: string) {
  const listed = (optionalEnv(env).ADMIN_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .includes(email.toLowerCase());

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

function actorSummary(actor: Viewer | null) {
  return actor === null ? null : { id: actor.id, name: actor.name };
}

/**
 * On the dev server tutors are never made to install the app: a phone on the LAN reaches it over
 * plain http, where it cannot be installed.
 */
function devSettings(env: Env, settings: Awaited<ReturnType<typeof getSettings>>) {
  return env.DEV_SHOW_MAGIC_LINK === "true"
    ? { ...settings, isInstallRequiredForTutors: false }
    : settings;
}

export const sessionRoutes = new Hono<AppEnv>()
  .post("/magic-link", validate("json", magicLinkRequestSchema), async (c) => {
    const { identifiant: email, callbackPath } = c.req.valid("json");

    // Before the access list too, so nobody can probe which addresses are on it at speed.
    const { success: isWithinLimit } = await c.env.SIGN_IN_LIMIT.limit({
      key: c.req.header("cf-connecting-ip") ?? "local",
    });

    if (!isWithinLimit) {
      throw new HTTPException(429, {
        message: "Trop de demandes depuis ce réseau. Réessayez dans une minute.",
      });
    }

    if (!(await isEmailAllowed(c.get("db"), email))) {
      throw new HTTPException(403, { message: NOT_ALLOWED_MESSAGE });
    }

    const waitSeconds = await signInMailWaitSeconds(c.get("db"), email);

    if (waitSeconds > 0) {
      throw new HTTPException(429, {
        message: `Un e-mail vient de partir à cette adresse. Réessayez dans ${waitSeconds} s.`,
      });
    }

    const secrets: SignInSecrets = {};

    const auth = authFor(c, {
      // Not Better Auth's own verify URL: that one spends the token on the first GET, and a
      // browser that opens the link twice (or a mail scanner) keeps a used token and no cookie.
      // This page verifies from script, so only the page that actually shows does it.
      onMagicLinkToken: (token) => {
        const link = new URL("/connexion/lien", new URL(c.req.url).origin);

        link.searchParams.set("jeton", token);

        if (callbackPath !== undefined) {
          link.searchParams.set("retour", callbackPath);
        }

        secrets.link = link.href;
      },
      onCode: (code) => {
        secrets.code = code;
      },
    });

    await auth.api.signInMagicLink({
      body: { email, callbackURL: callbackPath ?? "/" },
      headers: c.req.raw.headers,
    });

    await auth.api.sendVerificationOTP({ body: { email, type: "sign-in" } });

    if (secrets.link === undefined || secrets.code === undefined) {
      throw new Error("Better Auth generated no sign-in link or code.");
    }

    await sendMail(c.env, {
      to: email,
      subject: `${secrets.code} est votre code de connexion au tutorat`,
      ...renderMail({
        heading: "Connexion au tutorat",
        paragraphs: [
          "Saisissez ce code dans l’app Tutorat, ou touchez le bouton pour vous connecter dans le navigateur.",
        ],
        code: secrets.code,
        action: { label: "Me connecter", url: secrets.link },
        footnote: `Le code et le lien restent valables ${SIGN_IN_MINUTES} minutes. Si vous n’avez rien demandé, ignorez ce message.`,
      }),
    });

    const isDev = c.env.DEV_SHOW_MAGIC_LINK === "true";

    return c.json({ devLink: isDev ? secrets.link : null, devCode: isDev ? secrets.code : null });
  })
  .get("/me", async (c) => {
    const db = c.get("db");
    let viewer = c.get("viewer");

    // While the team acts for someone, the viewer is that person: never make them admin.
    if (viewer && !viewer.roles.includes("admin") && c.get("actor") === null) {
      const isGranted = await grantBootstrapAdmin(db, c.env, viewer.id, viewer.email);

      if (isGranted) {
        viewer = await loadViewer(db, viewer.id);
      }
    }

    return c.json({
      viewer,
      actor: actorSummary(c.get("actor")),
      features: await getFeatures(db),
      settings: devSettings(c.env, await getSettings(db)),
      vapidPublicKey: c.env.VAPID_PUBLIC_KEY,
    });
  });
