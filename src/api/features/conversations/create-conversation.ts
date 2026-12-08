import { and, eq } from "drizzle-orm";

import { conversationMembers, conversations } from "../../../shared/db/schema";
import type { CONVERSATION_TYPES } from "../../../shared/db/column-values";
import type { Db } from "../../lib/db";

type NewConversation = {
  type: (typeof CONVERSATION_TYPES)[number];
  lessonId?: string;
  groupId?: string;
  ownerId?: string;
  memberIds: ReadonlyArray<string>;
};

export async function addConversationMembers(
  db: Db,
  conversationId: string,
  memberIds: ReadonlyArray<string>,
) {
  const unique = [...new Set(memberIds)];

  if (unique.length > 0) {
    await db
      .insert(conversationMembers)
      .values(unique.map((userId) => ({ conversationId, userId })))
      .onConflictDoNothing();
  }
}

export async function removeConversationMember(db: Db, conversationId: string, userId: string) {
  await db
    .delete(conversationMembers)
    .where(
      and(
        eq(conversationMembers.conversationId, conversationId),
        eq(conversationMembers.userId, userId),
      ),
    );
}

/** Lesson and group chats are created with their lesson or group; members join as they do. */
export async function createConversation(db: Db, conversation: NewConversation) {
  const [created] = await db
    .insert(conversations)
    .values({
      type: conversation.type,
      lessonId: conversation.lessonId ?? null,
      groupId: conversation.groupId ?? null,
      ownerId: conversation.ownerId ?? null,
    })
    .returning({ id: conversations.id });

  if (!created) {
    throw new Error("Conversation not created");
  }

  await addConversationMembers(db, created.id, conversation.memberIds);

  return created.id;
}
