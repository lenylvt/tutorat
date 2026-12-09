import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { conversationMembers, conversations } from "../../../shared/db/schema";
import { isTeam } from "../../../shared/roles";
import type { Db } from "../../lib/db";
import type { Viewer } from "../../lib/viewer";

/**
 * Members read and write. The team reads and writes in every conversation (people are told at
 * their first visit); outside its own threads each message is signed as the team's, with the name.
 */
export async function loadConversationAccess(db: Db, viewer: Viewer, conversationId: string) {
  const [conversation] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, conversationId));

  const [membership] = await db
    .select()
    .from(conversationMembers)
    .where(
      and(
        eq(conversationMembers.conversationId, conversationId),
        eq(conversationMembers.userId, viewer.id),
      ),
    );

  const isTeamViewer = isTeam(viewer.roles);

  if (!conversation || (!membership && !isTeamViewer)) {
    throw new HTTPException(404, { message: "Conversation introuvable." });
  }

  const isTeamReply = !membership && isTeamViewer;

  return {
    conversation,
    isMember: membership !== undefined,
    canWrite: (membership !== undefined || isTeamReply) && conversation.archivedAt === null,
    isTeamReply:
      isTeamReply ||
      (isTeamViewer && conversation.type === "support" && conversation.ownerId !== viewer.id),
  };
}
