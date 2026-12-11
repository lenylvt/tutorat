import { and, desc, eq, isNull, sql } from "drizzle-orm";

import { conversationMembers, conversations } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";

// A list shows this many; D1 binds at most 100 parameters, and summaries query them by id.
const LIST_SIZE = 90;

/**
 * A person's conversations, their own thread with the team first (it heads the list however old),
 * then the most recently active, as many as a list shows.
 */
export async function recentConversationIds(db: Db, userId: string) {
  const rows = await db
    .select({ id: conversations.id })
    .from(conversationMembers)
    .innerJoin(conversations, eq(conversations.id, conversationMembers.conversationId))
    .where(and(eq(conversationMembers.userId, userId), isNull(conversations.deletedAt)))
    .orderBy(
      desc(sql`${conversations.type} = 'support' and ${conversations.ownerId} = ${userId}`),
      desc(sql`coalesce(${conversations.lastMessageAt}, ${conversations.createdAt})`),
    )
    .limit(LIST_SIZE);

  return rows.map((row) => row.id);
}
