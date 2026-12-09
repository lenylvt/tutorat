import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin, emailOTP, magicLink } from "better-auth/plugins";
import { z } from "zod";

import { displayName } from "../../shared/display-name";
import { accounts, sessions, users, verifications } from "../../shared/db/schema";
import type { Db } from "./db";
import { isEmailAllowed } from "./is-email-allowed";

/** Shown when access is restricted and the address is not on the list. */
export const NOT_ALLOWED_MESSAGE = "Cette adresse n’est pas sur la liste du lycée.";
const YEAR_IN_SECONDS = 60 * 60 * 24 * 365;
/** How long the e-mailed link and code stay valid. */
export const SIGN_IN_MINUTES = 30;

// Every path that sends or redeems a sign-in e-mail: the access list guards them all.
const SIGN_IN_PATHS = new Set([
  "/sign-in/magic-link",
  "/email-otp/send-verification-otp",
  "/sign-in/email-otp",
]);

const emailBodySchema = z.object({ email: z.string() }).loose();

/**
 * Receives the link token and the code Better Auth generates. They are not mailed here: the
 * sign-in route puts both in one mail, the link for browsers and the code for the installed app,
 * whose cookies the mail app's browser cannot reach.
 */
export type SignInCollector = {
  onMagicLinkToken: (token: string) => void;
  onCode: (code: string) => void;
};

type AuthOptions = { env: Env; db: Db; baseURL: string; collector?: SignInCollector };

export function createAuth({ env, db, baseURL, collector }: AuthOptions) {
  return betterAuth({
    baseURL,
    basePath: "/api/auth",
    // Codes and links are sent by /api/session/magic-link only. Over HTTP these two would issue a
    // fresh code without mailing it, silently replacing the one a student just received.
    disabledPaths: ["/sign-in/magic-link", "/email-otp/send-verification-otp"],
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    // A year, renewed at each visit: students sign in once on their phone. The signed cookie
    // cache spares the session lookups of a page's burst of requests; a revoked session lasts
    // at most its minute (roles and suspensions are read from D1 at every request anyway).
    session: {
      expiresIn: YEAR_IN_SECONDS,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 60 },
    },
    advanced: { cookiePrefix: "tutorat" },
    hooks: {
      // The access list applies to Better Auth's own endpoint too, not only to /api/session.
      before: createAuthMiddleware(async (ctx) => {
        if (!SIGN_IN_PATHS.has(ctx.path)) {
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
        expiresIn: 60 * SIGN_IN_MINUTES,
        sendMagicLink: async ({ token }) => {
          collector?.onMagicLinkToken(token);
        },
      }),
      emailOTP({
        expiresIn: 60 * SIGN_IN_MINUTES,
        storeOTP: "hashed",
        sendVerificationOTP: async ({ otp, type }) => {
          if (type === "sign-in") {
            collector?.onCode(otp);
          }
        },
      }),
      // Session revocation; its impersonation endpoints are closed in api/index.ts.
      admin({ defaultRole: "user", adminRoles: ["admin"] }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

/** The auth instance for one request: Workers bindings only exist per request. */
export function authFor(
  c: { env: Env; req: { url: string }; get: (key: "db") => Db },
  collector?: SignInCollector,
) {
  return createAuth({ env: c.env, db: c.get("db"), baseURL: new URL(c.req.url).origin, collector });
}
