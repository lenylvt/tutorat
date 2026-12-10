import { and, eq, gte, inArray, isNull } from "drizzle-orm";
import type { z } from "zod";

import {
  conversationMembers,
  conversations,
  messages,
  notifications,
} from "../../../shared/db/schema";
import type { messageSchema } from "../../../shared/conversations";
import type { Db } from "../../lib/db";
import type { Viewer } from "../../lib/viewer";
import { linkFiles, linkedFiles } from "../files/file-links";
import { relayToRoom } from "./relay-to-room";
import { publishLive } from "../live/publish-live";
import { notify, teamRecipients } from "../notifications/notify";

type NewMessage = z.infer<typeof messageSchema>;

type Conversation = typeof conversations.$inferSelect;

const GROUPING_MS = 15 * 60 * 1000;

// Message notifications are grouped: nobody gets a second one while the first is unread and recent.
async function recipientsToNotify(db: Db, userIds: Array<string>, link: string) {
  if (userIds.length === 0) {
    return [];
  }

  const recent = await db
    .select({ userId: notifications.userId })
    .from(notifications)
    .where(
      and(
        inArray(notifications.userId, userIds),
        eq(notifications.event, "message"),
        eq(notifications.link, link),
        isNull(notifications.readAt),
        gte(notifications.createdAt, new Date(Date.now() - GROUPING_MS)),
      ),
    );

  return userIds.filter((id) => !recent.some((row) => row.userId === id));
}

/** Saves a message, relays it live through the conversation's Durable Object, then notifies. */
export async function postMessage(
  env: Env,
  db: Db,
  viewer: Viewer,
  conversation: Conversation,
  input: NewMessage,
  isFromTeam: boolean,
) {
  const [message] = await db
    .insert(messages)
    .values({
      conversationId: conversation.id,
      authorId: viewer.id,
      body: input.body,
      isFromTeam,
      linkType: input.linkType,
      linkId: input.linkId,
      replyToId: input.replyToId ?? null,
    })
    .returning();

  if (!message) {
    throw new Error("Message not saved");
  }

  await linkFiles(db, viewer.id, input.fileIds, "message", message.id);

  await db
    .update(conversations)
    .set({ lastMessageAt: message.createdAt })
    .where(eq(conversations.id, conversation.id));

  await db
    .update(conversationMembers)
    .set({ lastReadAt: message.createdAt })
    .where(
      and(
        eq(conversationMembers.conversationId, conversation.id),
        eq(conversationMembers.userId, viewer.id),
      ),
    );

  const outgoing = {
    ...message,
    authorName: viewer.name,
    files: await linkedFiles(db, "message", [message.id]),
  };

  return {
    message: outgoing,
    afterResponse: async () => {
      // The apps re-read the thread from the API, the one source of what a message looks like.
      await relayToRoom(env, conversation.id, { type: "message" });

      const members = await db
        .select({ userId: conversationMembers.userId })
        .from(conversationMembers)
        .where(eq(conversationMembers.conversationId, conversation.id));

      // Everyone's conversation list moves this thread up, read or not.
      await publishLive(
        env,
        members.map((member) => member.userId),
        ["conversations"],
      );

      const isOwnerWritingToTeam =
        conversation.type === "support" && conversation.ownerId === viewer.id;

      // The team's inbox, and its "à répondre" count, move with every support message.
      if (conversation.type === "support") {
        await publishLive(env, await teamRecipients(db, false), ["team"]);
      }

      const audience = isOwnerWritingToTeam
        ? await teamRecipients(db, false)
        : members.map((member) => member.userId);

      // The team reads support threads at the same address as everyone else.
      const link = `/messages/${conversation.id}`;

      const recipients = await recipientsToNotify(
        db,
        audience.filter((id) => id !== viewer.id),
        link,
      );

      await notify(env, db, recipients, "message", {
        title: isFromTeam ? `${viewer.name} (équipe)` : viewer.name,
        body: input.body === "" ? "Fichier envoyé" : input.body.slice(0, 140),
        link,
      });
    },
  };
}
