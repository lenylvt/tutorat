import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin, magicLink } from "better-auth/plugins";
import { z } from "zod";

import { MONLYCEE_DOMAIN } from "../../shared/auth";
import { displayName } from "../../shared/display-name";
import { accounts, sessions, users, verifications } from "../../shared/db/schema";
import type { Db } from "./db";
import { sendMail } from "./mail";

const YEAR_IN_SECONDS = 60 * 60 * 24 * 365;
const emailBodySchema = z.object({ email: z.string() }).loose();

type AuthOptions = {
  env: Env;
  db: Db;
  baseURL: string;
  /** Called with each magic link sent, so dev can show it on screen. */
  onMagicLink?: (url: string) => void;
};

function identifiantOf(email: string) {
  return email.toLowerCase().replace(`@${MONLYCEE_DOMAIN}`, "");
}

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
    user: {
      additionalFields: { identifiant: { type: "string", required: false, input: false } },
    },
    advanced: { cookiePrefix: "tutorat" },
    hooks: {
      // Only monlycee.net addresses may ask for a link, whichever route sends it.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-in/magic-link") {
          return;
        }

        const body = emailBodySchema.safeParse(ctx.body);

        if (!body.success || !body.data.email.toLowerCase().endsWith(`@${MONLYCEE_DOMAIN}`)) {
          throw new APIError("BAD_REQUEST", { message: "Adresse monlycee.net attendue." });
        }
      }),
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const identifiant = identifiantOf(user.email);

            return { data: { ...user, identifiant, name: user.name || displayName(identifiant) } };
          },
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
            text: `Bonjour,\n\nTouchez ce lien pour vous connecter au tutorat :\n${url}\n\nIl reste valable 30 minutes. Si vous n’avez rien demandé, ignorez ce message.`,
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
