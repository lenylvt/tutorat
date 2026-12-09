import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";

import type { AppEnv } from "./lib/app-env";
import { authFor } from "./lib/auth";
import { getDb } from "./lib/db";
import { ensureSeeded } from "./lib/seed/ensure-seeded";
import { startActingFor } from "./lib/act-for";
import { loadViewer } from "./lib/viewer";
import { recordActFor } from "./features/team/record-act-for";
import { chatRequestRoutes } from "./features/conversations/chat-request-routes";
import { conversationRoutes } from "./features/conversations/routes";
import { fileRoutes } from "./features/files/routes";
import { groupRoutes } from "./features/groups/routes";
import { openHourRoutes } from "./features/open-hours/routes";
import { lessonRoutes } from "./features/lessons/routes";
import { liveRoutes } from "./features/live/routes";
import { meRoutes } from "./features/me/routes";
import { peopleRoutes } from "./features/people/routes";
import { reportRoutes } from "./features/reports/routes";
import { roomRoutes } from "./features/rooms/routes";
import { agendaRoutes } from "./features/agenda/routes";
import { runScheduled } from "./features/scheduler/run-scheduled";
import { teamRoutes } from "./features/team/routes";
import { requestRoutes } from "./features/requests/routes";
import { schoolRoutes } from "./features/school/routes";
import { sessionRoutes } from "./features/session/routes";
import { tutorRoutes } from "./features/tutor/routes";

const app = new Hono<AppEnv>();

// Typed once here, so helpers taking a plain Context<AppEnv> accept it.
app.use(
  "/api/*",
  createMiddleware<AppEnv>(async (c, next) => {
    const db = getDb(c.env.DB);

    c.set("db", db);

    c.set("viewer", null);

    c.set("actor", null);

    await ensureSeeded(db);

    if (c.req.path.startsWith("/api/auth/")) {
      await next();

      return;
    }

    const { headers, response: session } = await authFor(c).api.getSession({
      headers: c.req.raw.headers,
      returnHeaders: true,
    });

    if (session) {
      c.set("viewer", await loadViewer(db, session.user.id));

      await startActingFor(c);
    }

    await next();

    await recordActFor(c);

    // The session cookie cache, refreshed once its minute is up: without it every request would
    // look the session up in D1 again.
    const cookies = headers.getSetCookie();

    if (cookies.length > 0) {
      // A copy: some responses (a proxied fetch, a redirect) have read-only headers.
      c.res = new Response(c.res.body, c.res);

      for (const cookie of cookies) {
        c.res.headers.append("Set-Cookie", cookie);
      }
    }
  }),
);

// The team acts for people through "Agir pour" (journaled, told to them), never by taking their session.
app.on(["POST"], ["/api/auth/admin/impersonate-user", "/api/auth/admin/stop-impersonating"], (c) =>
  c.json({ error: { code: "not_found", message: "Introuvable." } }, 404),
);

app.on(["GET", "POST"], "/api/auth/*", async (c) => authFor(c).handler(c.req.raw));

const routes = app
  .route("/api/session", sessionRoutes)
  .route("/api/me", meRoutes)
  .route("/api/live", liveRoutes)
  .route("/api/school", schoolRoutes)
  .route("/api/tutor", tutorRoutes)
  .route("/api/requests", requestRoutes)
  .route("/api/lessons", lessonRoutes)
  .route("/api/agenda", agendaRoutes)
  .route("/api/rooms", roomRoutes)
  .route("/api/groups", groupRoutes)
  .route("/api/open-hours", openHourRoutes)
  .route("/api/files", fileRoutes)
  .route("/api/conversations", conversationRoutes)
  .route("/api/chat-requests", chatRequestRoutes)
  .route("/api/reports", reportRoutes)
  .route("/api/people", peopleRoutes)
  .route("/api/team", teamRoutes);

app.onError((error, c) => {
  if (error instanceof HTTPException) {
    return c.json({ error: { code: error.status, message: error.message } }, error.status);
  }

  // One object per failure, so Workers Logs indexes each field. The reference is the request's Ray
  // ID: shown to the person, it finds this very line when they pass it on to the team.
  const reference = c.req.header("cf-ray") ?? crypto.randomUUID().slice(0, 8);

  console.error({
    message: "Unexpected API error",
    reference,
    method: c.req.method,
    path: c.req.path,
    userId: c.get("viewer")?.id ?? null,
    error: error.message,
    stack: error.stack,
  });

  return c.json({ error: { code: 500, message: `Erreur interne (réf. ${reference}).` } }, 500);
});

export type AppType = typeof routes;

export { ConversationRoom } from "./features/conversations/conversation-room";

export { LiveChannel } from "./features/live/live-channel";

export { BookingDesk } from "./features/requests/booking-desk";

export default {
  fetch: app.fetch,
  async scheduled(_controller, env, context) {
    context.waitUntil(runScheduled(env));
  },
} satisfies ExportedHandler<Env>;
