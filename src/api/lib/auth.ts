import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin, magicLink } from "better-auth/plugins";
import { z } from "zod";

import { displayName } from "../../shared/display-name";
import { accounts, sessions, users, verifications } from "../../shared/db/schema";
import type { Db } from "./db";
import { isEmailAllowed } from "./is-email-allowed";
import { sendMail } from "./mail";
import { renderMail } from "./render-mail";

/** Shown when access is restricted and the address is not on the list. */
export const NOT_ALLOWED_MESSAGE = "Cette adresse n’est pas sur la liste du lycée.";
const YEAR_IN_SECONDS = 60 * 60 * 24 * 365;
const emailBodySchema = z.object({ email: z.string() }).loose();

type AuthOptions = {
  env: Env;
  db: Db;
  baseURL: string;
  /** Called with each magic link sent, so dev can show it on screen. */
  onMagicLink?: (url: string) => void;
};

export function createAuth({ env, db, baseURL, onMagicLink }: AuthOptions) {
  return betterAuth({
    baseURL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    // A year, renewed at each visit: students sign in once on their phone.
    session: { expiresIn: YEAR_IN_SECONDS, updateAge: 60 * 60 * 24 },
    advanced: { cookiePrefix: "tutorat" },
    hooks: {
      // The access list applies to Better Auth's own endpoint too, not only to /api/session.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-in/magic-link") {
          return;
        }

        const body = emailBodySchema.safeParse(ctx.body);

        if (!body.success) {
          throw new APIError("BAD_REQUEST", { message: "Adresse e-mail attendue." });
        }

        if (!(await isEmailAllowed(db, body.data.email))) {
          throw new APIError("FORBIDDEN", { message: NOT_ALLOWED_MESSAGE });
        }
      }),
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: { ...user, name: user.name || displayName(user.email) },
          }),
        },
      },
    },
    plugins: [
      magicLink({
        expiresIn: 60 * 30,
        sendMagicLink: async ({ email, url }) => {
          onMagicLink?.(url);

          await sendMail(env, {
            to: email,
            subject: "Votre lien de connexion au tutorat",
            ...renderMail({
              appUrl: env.APP_URL,
              heading: "Votre lien de connexion",
              paragraphs: [
                "Touchez le bouton pour vous connecter au tutorat. Le lien reste valable 30 minutes.",
              ],
              action: { label: "Me connecter", url },
              footnote: "Si vous n’avez rien demandé, ignorez ce message.",
            }),
          });
        },
      }),
      // "Voir comme" (impersonation) and session revocation.
      admin({ defaultRole: "user", adminRoles: ["admin"] }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

/** The auth instance for one request: Workers bindings only exist per request. */
export function authFor(
  c: { env: Env; req: { url: string }; get: (key: "db") => Db },
  onMagicLink?: (url: string) => void,
) {
  return createAuth({
    env: c.env,
    db: c.get("db"),
    baseURL: new URL(c.req.url).origin,
    onMagicLink,
  });
}
