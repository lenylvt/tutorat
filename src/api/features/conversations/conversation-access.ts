import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { conversationMembers, conversations } from "../../../shared/db/schema";
import { isTeam } from "../../../shared/roles";
import type { Db } from "../../lib/db";
import type { Viewer } from "../../lib/viewer";
import { addConversationMembers } from "./create-conversation";
import { isEntitledTo, isLeavable } from "./conversation-entitlement";

/**
 * Members read and write; one who left a lesson or group chat rejoins it here. The team reads and writes in every conversation (people are told at
 * their first visit); outside its own threads each message is signed as the team's, with the name.
 */
export async function loadConversationAccess(db: Db, viewer: Viewer, conversationId: string) {
  const [conversation] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, conversationId));

  let [membership] = await db
    .select()
    .from(conversationMembers)
    .where(
      and(
        eq(conversationMembers.conversationId, conversationId),
        eq(conversationMembers.userId, viewer.id),
      ),
    );

  // Someone who left a lesson or group chat comes back by opening it from the lesson or group.
  if (
    conversation &&
    !membership &&
    conversation.archivedAt === null &&
    conversation.deletedAt === null &&
    isLeavable(conversation) &&
    (await isEntitledTo(db, viewer.id, conversation))
  ) {
    await addConversationMembers(db, conversation.id, [viewer.id]);

    membership = { conversationId: conversation.id, userId: viewer.id, lastReadAt: null };
  }

  const isTeamViewer = isTeam(viewer.roles);

  // A deleted conversation no longer exists for its members; the team still reads it.
  const isHidden = conversation?.deletedAt !== null && !isTeamViewer;

  if (!conversation || isHidden || (!membership && !isTeamViewer)) {
    throw new HTTPException(404, { message: "Conversation introuvable." });
  }

  const isTeamReply = !membership && isTeamViewer;

  return {
    conversation,
    isMember: membership !== undefined,
    canWrite:
      (membership !== undefined || isTeamReply) &&
      conversation.archivedAt === null &&
      conversation.deletedAt === null,
    isTeamReply:
      isTeamReply ||
      (isTeamViewer && conversation.type === "support" && conversation.ownerId !== viewer.id),
  };
}
