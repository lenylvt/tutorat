import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { conversationMembers, conversations } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";

function membershipOf(userId: string, conversationId: string) {
  return and(
    eq(conversationMembers.conversationId, conversationId),
    eq(conversationMembers.userId, userId),
  );
}

export async function markConversationRead(db: Db, userId: string, conversationId: string) {
  await db
    .update(conversationMembers)
    .set({ lastReadAt: new Date() })
    .where(membershipOf(userId, conversationId));
}

/** Puts the read mark just before the last message, so only that one counts as new again. */
export async function markConversationUnread(db: Db, userId: string, conversationId: string) {
  const [conversation] = await db
    .select({ lastMessageAt: conversations.lastMessageAt })
    .from(conversations)
    .where(eq(conversations.id, conversationId));

  if (!conversation?.lastMessageAt) {
    throw new HTTPException(400, { message: "Il n’y a aucun message à marquer comme non lu." });
  }

  await db
    .update(conversationMembers)
    .set({ lastReadAt: new Date(conversation.lastMessageAt.getTime() - 1) })
    .where(membershipOf(userId, conversationId));
}
