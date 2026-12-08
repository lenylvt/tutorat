import { and, eq, isNull } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { MESSAGE_REACTIONS } from "../../../shared/db/column-values";
import { messageReactions, messages } from "../../../shared/db/schema";
import type { Reaction } from "../../../shared/reactions";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";
import type { Viewer } from "../../lib/viewer";
import { loadConversationAccess } from "./conversation-access";
import { relayToRoom } from "./relay-to-room";

/** For each message, its reactions counted in their fixed order, and whether the reader gave each. */
export async function loadReactions(db: Db, messageIds: ReadonlyArray<string>, viewerId: string) {
  const given =
    messageIds.length === 0
      ? []
      : await db
          .select({
            messageId: messageReactions.messageId,
            userId: messageReactions.userId,
            reaction: messageReactions.reaction,
          })
          .from(messageReactions)
          .where(inList(messageReactions.messageId, messageIds));

  return (messageId: string) =>
    MESSAGE_REACTIONS.flatMap((reaction) => {
      const same = given.filter((row) => row.messageId === messageId && row.reaction === reaction);

      return same.length === 0
        ? []
        : [{ reaction, count: same.length, isMine: same.some((row) => row.userId === viewerId) }];
    });
}

/** Gives (`isOn`) or takes back one reaction on a message, for someone who may write here. */
export async function setReaction(
  env: Env,
  db: Db,
  viewer: Viewer,
  target: { conversationId: string; messageId: string; reaction: Reaction },
  isOn: boolean,
) {
  const access = await loadConversationAccess(db, viewer, target.conversationId);

  if (!access.canWrite) {
    throw new HTTPException(403, { message: "Vous ne pouvez pas réagir ici." });
  }

  const [message] = await db
    .select({ id: messages.id })
    .from(messages)
    .where(
      and(
        eq(messages.id, target.messageId),
        eq(messages.conversationId, access.conversation.id),
        isNull(messages.deletedAt),
      ),
    );

  if (!message) {
    throw new HTTPException(404, { message: "Message introuvable." });
  }

  const row = { messageId: message.id, userId: viewer.id, reaction: target.reaction };

  await (isOn
    ? db.insert(messageReactions).values(row).onConflictDoNothing()
    : db
        .delete(messageReactions)
        .where(
          and(
            eq(messageReactions.messageId, row.messageId),
            eq(messageReactions.userId, row.userId),
            eq(messageReactions.reaction, row.reaction),
          ),
        ));

  return async () => relayToRoom(env, access.conversation.id, { type: "reaction" });
}
