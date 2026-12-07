import { and, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { chatRequests, users } from "../../../shared/db/schema";
import { chatRequestResponseSchema, chatRequestSchema } from "../../../shared/conversations";
import type { AppEnv } from "../../lib/app-env";
import { inBackground } from "../../lib/in-background";
import { requireFeature } from "../../lib/settings";
import { validate } from "../../lib/validate";
import { requireActive, requireViewer } from "../../lib/viewer";
import { notify } from "../notifications/notify";
import { findOrCreateDirect } from "./direct-conversations";

export const chatRequestRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const viewer = requireViewer(c);

    const rows = await c
      .get("db")
      .select({ request: chatRequests, fromName: users.name })
      .from(chatRequests)
      .innerJoin(users, eq(users.id, chatRequests.fromId))
      .where(and(eq(chatRequests.toId, viewer.id), eq(chatRequests.status, "pending")))
      .orderBy(desc(chatRequests.createdAt));

    return c.json(rows.map((row) => ({ ...row.request, fromName: row.fromName })));
  })
  .post("/", validate("json", chatRequestSchema), async (c) => {
    const viewer = requireActive(c);
    const db = c.get("db");

    await requireFeature(db, "directChats");

    const { toId, message } = c.req.valid("json");

    const [recipient] = await db.select({ id: users.id }).from(users).where(eq(users.id, toId));

    if (!recipient || toId === viewer.id) {
      throw new HTTPException(404, { message: "Personne introuvable." });
    }

    const [request] = await db
      .insert(chatRequests)
      .values({ fromId: viewer.id, toId, message: message === "" ? null : message })
      .returning();

    inBackground(
      c,
      notify(c.env, db, [toId], "chat_request", {
        title: "Demande de chat",
        body: `${viewer.name} aimerait discuter avec vous.`,
        link: "/messages",
      }),
    );

    return c.json(request, 201);
  })
  .post("/:id/respond", validate("json", chatRequestResponseSchema), async (c) => {
    const viewer = requireActive(c);
    const db = c.get("db");
    const { isAccepted } = c.req.valid("json");

    const [request] = await db
      .update(chatRequests)
      .set({ status: isAccepted ? "accepted" : "declined" })
      .where(
        and(
          eq(chatRequests.id, c.req.param("id")),
          eq(chatRequests.toId, viewer.id),
          eq(chatRequests.status, "pending"),
        ),
      )
      .returning();

    if (!request) {
      throw new HTTPException(404, { message: "Demande introuvable." });
    }

    if (!isAccepted) {
      return c.json({ conversationId: null });
    }

    const conversationId = await findOrCreateDirect(db, request.fromId, viewer.id);

    inBackground(
      c,
      notify(c.env, db, [request.fromId], "chat_request", {
        title: "Demande de chat acceptée",
        body: `${viewer.name} a accepté de discuter.`,
        link: `/messages/${conversationId}`,
      }),
    );

    return c.json({ conversationId });
  });
