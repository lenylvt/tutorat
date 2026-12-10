import { and, desc, eq, isNull } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import { conversationMembers, conversations, messages, users } from "../../../shared/db/schema";
import { directChatSchema, messageSchema } from "../../../shared/conversations";
import { reactionSchema } from "../../../shared/reactions";
import { isTeam } from "../../../shared/roles";
import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import { inBackground } from "../../lib/in-background";
import { requireFeature } from "../../lib/settings";
import { validate } from "../../lib/validate";
import { requireActive, requireViewer } from "../../lib/viewer";
import { linkedFiles } from "../files/file-links";
import { loadConversationContext } from "./conversation-context";
import { loadConversationAccess } from "./conversation-access";
import { summarizeConversations } from "./conversation-summaries";
import { WRITER_HEADER } from "./conversation-room";
import { createConversation, removeConversationMember } from "./create-conversation";
import { isLeavable } from "./conversation-entitlement";
import { findOrCreateDirect, haveMet } from "./direct-conversations";
import { postMessage } from "./post-message";
import { recentConversationIds } from "./recent-conversation-ids";
import { loadReactions, setReaction } from "./reactions";
import { markConversationRead, markConversationUnread } from "./read-state";
import { relayToRoom } from "./relay-to-room";
import { loadQuotes, requireReplyTarget } from "./reply-quotes";
import { inEu } from "../../lib/in-eu";
import { publishLive } from "../live/publish-live";

const reactionParamSchema = z.object({
  id: z.string().min(1),
  messageId: z.string().min(1),
  reaction: reactionSchema,
});

function target(param: z.infer<typeof reactionParamSchema>) {
  return { conversationId: param.id, messageId: param.messageId, reaction: param.reaction };
}

export const conversationRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    return c.json(
      await summarizeConversations(db, await recentConversationIds(db, viewer.id), viewer.id),
    );
  })
  .post("/support", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    await requireFeature(db, "supportChat");

    if (isTeam(viewer.roles)) {
      throw new HTTPException(403, { message: "L’équipe répond aux messages depuis Support." });
    }

    const [existing] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(
        and(
          eq(conversations.type, "support"),
          eq(conversations.ownerId, viewer.id),
          isNull(conversations.archivedAt),
        ),
      );

    const id =
      existing?.id ??
      (await createConversation(db, {
        type: "support",
        ownerId: viewer.id,
        memberIds: [viewer.id],
      }));

    return c.json({ conversationId: id });
  })
  .post("/direct", validate("json", directChatSchema), async (c) => {
    const viewer = requireActive(c);
    const db = c.get("db");

    await requireFeature(db, "directChats");

    const { userId } = c.req.valid("json");

    if (userId === viewer.id || !(await haveMet(db, viewer.id, userId))) {
      return c.json({ conversationId: null, needsRequest: true });
    }

    return c.json({
      conversationId: await findOrCreateDirect(db, viewer.id, userId),
      needsRequest: false,
    });
  })
  .get("/:id", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    const access = await loadConversationAccess(db, viewer, c.req.param("id"));

    const [summary] = await summarizeConversations(db, [access.conversation.id], viewer.id);

    const rows = await db
      .select({ message: messages, authorName: users.name })
      .from(messages)
      .innerJoin(users, eq(users.id, messages.authorId))
      .where(eq(messages.conversationId, access.conversation.id))
      // The newest 300, read back oldest first: a long thread must still show its latest messages.
      .orderBy(desc(messages.createdAt))
      .limit(300)
      .then((newestFirst) => newestFirst.toReversed());

    const attachments = await linkedFiles(
      db,
      "message",
      rows.map((row) => row.message.id),
    );

    const reactionsOf = await loadReactions(
      db,
      rows.map((row) => row.message.id),
      viewer.id,
    );

    const quoteOf = await loadQuotes(
      db,
      rows.map((row) => row.message),
    );

    // Read before this visit marks everything read: the thread opens at what was new.
    const people = await db
      .select({ id: users.id, name: users.name, lastReadAt: conversationMembers.lastReadAt })
      .from(conversationMembers)
      .innerJoin(users, eq(users.id, conversationMembers.userId))
      .where(eq(conversationMembers.conversationId, access.conversation.id));

    const readUpTo = people.find((person) => person.id === viewer.id)?.lastReadAt ?? null;

    // Only a chat between two says "Vu": in a group, who read what stays with each person.
    const other =
      access.isMember && access.conversation.type === "direct"
        ? people.find((person) => person.id !== viewer.id)
        : undefined;

    if (access.isMember) {
      await db
        .update(conversationMembers)
        .set({ lastReadAt: new Date() })
        .where(
          and(
            eq(conversationMembers.conversationId, access.conversation.id),
            eq(conversationMembers.userId, viewer.id),
          ),
        );

      const hasReadNew = rows.some(
        ({ message }) =>
          message.authorId !== viewer.id && (readUpTo === null || message.createdAt > readUpTo),
      );

      // Only when something new was read: the other side's re-read then finds nothing new, so
      // the two apps never wake each other in a loop.
      if (other && hasReadNew) {
        inBackground(
          c,
          relayToRoom(c.env, access.conversation.id, { type: "read", readerId: viewer.id }),
        );
      }
    }

    return c.json({
      ...summary,
      ...(await loadConversationContext(db, access.conversation)),
      canWrite: access.canWrite,
      isTeamReply: access.isTeamReply,
      canLeave: access.isMember && isLeavable(access.conversation),
      canDelete: isTeam(viewer.roles),
      readUpTo,
      seenUpTo: other?.lastReadAt ?? null,
      members: people.map(({ id, name }) => ({ id, name })),
      messages: rows.map(({ message, authorName }) => ({
        ...message,
        body: message.deletedAt ? "" : message.body,
        authorName,
        replyTo: message.deletedAt ? null : quoteOf(message.replyToId),
        files: message.deletedAt ? [] : attachments.filter((file) => file.targetId === message.id),
        reactions: message.deletedAt ? [] : reactionsOf(message.id),
      })),
    });
  })
  .post("/:id/messages", validate("json", messageSchema), async (c) => {
    const viewer = requireActive(c);
    const db = c.get("db");

    const access = await loadConversationAccess(db, viewer, c.req.param("id"));

    if (!access.canWrite) {
      throw new HTTPException(403, { message: "Vous ne pouvez pas écrire ici." });
    }

    const input = c.req.valid("json");

    if (input.replyToId) {
      await requireReplyTarget(db, access.conversation.id, input.replyToId);
    }

    const result = await postMessage(
      c.env,
      db,
      viewer,
      access.conversation,
      input,
      access.isTeamReply,
    );

    inBackground(c, result.afterResponse());

    return c.json(result.message, 201);
  })
  .post("/:id/read", async (c) => {
    const viewer = requireViewer(c);

    await markConversationRead(c.get("db"), viewer.id, c.req.param("id"));

    inBackground(c, publishLive(c.env, [viewer.id], ["conversations"]));

    return c.body(null, 204);
  })
  .delete("/:id/read", async (c) => {
    const viewer = requireViewer(c);

    await markConversationUnread(c.get("db"), viewer.id, c.req.param("id"));

    inBackground(c, publishLive(c.env, [viewer.id], ["conversations"]));

    return c.body(null, 204);
  })
  // Leaving a lesson or group chat takes it out of the list and stops its notifications.
  .delete("/:id/membership", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    const [conversation] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, c.req.param("id")));

    if (!conversation) {
      throw new HTTPException(404, { message: "Conversation introuvable." });
    }

    if (!isLeavable(conversation)) {
      throw new HTTPException(400, {
        message: "Seuls les chats de séance et de groupe peuvent être quittés.",
      });
    }

    await removeConversationMember(db, conversation.id, viewer.id);

    return c.body(null, 204);
  })
  .delete("/:id/messages/:messageId", async (c) => {
    const viewer = requireViewer(c);

    if (!isTeam(viewer.roles)) {
      throw new HTTPException(403, { message: "Seule l’équipe supprime des messages." });
    }

    const db = c.get("db");

    await db
      .update(messages)
      .set({ deletedAt: new Date() })
      .where(
        and(
          eq(messages.id, c.req.param("messageId")),
          eq(messages.conversationId, c.req.param("id")),
        ),
      );

    await audit(db, viewer.id, {
      action: "message.delete",
      targetType: "message",
      targetId: c.req.param("messageId"),
    });

    return c.body(null, 204);
  })
  .put(
    "/:id/messages/:messageId/reactions/:reaction",
    validate("param", reactionParamSchema),
    async (c) => {
      const relay = await setReaction(
        c.env,
        c.get("db"),
        requireActive(c),
        target(c.req.valid("param")),
        true,
      );

      inBackground(c, relay());

      return c.body(null, 204);
    },
  )
  .delete(
    "/:id/messages/:messageId/reactions/:reaction",
    validate("param", reactionParamSchema),
    async (c) => {
      const relay = await setReaction(
        c.env,
        c.get("db"),
        requireActive(c),
        target(c.req.valid("param")),
        false,
      );

      inBackground(c, relay());

      return c.body(null, 204);
    },
  )
  .get("/:id/live", async (c) => {
    const viewer = requireViewer(c);

    const access = await loadConversationAccess(c.get("db"), viewer, c.req.param("id"));

    if (c.req.header("Upgrade") !== "websocket") {
      throw new HTTPException(426, { message: "WebSocket attendu." });
    }

    const room = inEu(c.env.CONVERSATIONS).getByName(access.conversation.id);
    const headers = new Headers(c.req.raw.headers);

    // Always set here, so an app cannot pass itself off as someone else; encoded, since a header
    // carries no accented letter.
    headers.set(
      WRITER_HEADER,
      access.canWrite
        ? encodeURIComponent(JSON.stringify({ id: viewer.id, name: viewer.name }))
        : "",
    );

    return room.fetch(new Request(c.req.raw, { headers }));
  });
