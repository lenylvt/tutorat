import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { conversationMembers, conversations } from "../../../shared/db/schema";
import { isTeam } from "../../../shared/roles";
import { audit } from "../../lib/audit";
import type { Db } from "../../lib/db";
import type { Viewer } from "../../lib/viewer";
import { publishLive } from "../live/publish-live";
import { teamRecipients } from "../notifications/notify";
import { relayToRoom } from "./relay-to-room";

/** Marks the conversation deleted. Its messages, reactions and files all stay where they are. */
export async function hideConversation(db: Db, viewer: Viewer, conversationId: string) {
  await db
    .update(conversations)
    .set({ deletedAt: new Date(), deletedById: viewer.id })
    .where(eq(conversations.id, conversationId));

  if (isTeam(viewer.roles)) {
    await audit(db, viewer.id, {
      action: "conversation.delete",
      targetType: "conversation",
      targetId: conversationId,
    });
  }
}

/** The team restores any conversation; someone else only the one they just deleted ("Annuler"). */
export async function restoreConversation(db: Db, viewer: Viewer, conversationId: string) {
  const [conversation] = await db
    .select({ deletedById: conversations.deletedById })
    .from(conversations)
    .where(eq(conversations.id, conversationId));

  if (!conversation || (!isTeam(viewer.roles) && conversation.deletedById !== viewer.id)) {
    throw new HTTPException(404, { message: "Conversation introuvable." });
  }

  await db
    .update(conversations)
    .set({ deletedAt: null, deletedById: null })
    .where(eq(conversations.id, conversationId));

  if (isTeam(viewer.roles)) {
    await audit(db, viewer.id, {
      action: "conversation.restore",
      targetType: "conversation",
      targetId: conversationId,
    });
  }
}

/** Open screens and lists, the members' and the team's, re-read what they may still see. */
export async function announceVisibility(env: Env, db: Db, conversationId: string) {
  const members = await db
    .select({ userId: conversationMembers.userId })
    .from(conversationMembers)
    .where(eq(conversationMembers.conversationId, conversationId));

  await relayToRoom(env, conversationId, { type: "message" });

  await publishLive(
    env,
    members.map((member) => member.userId),
    ["conversations"],
  );

  await publishLive(env, await teamRecipients(db, false), ["team"]);
}
