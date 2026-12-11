import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";

import { conversations, messages } from "../../../shared/db/schema";
import type { TeamConversationFilter } from "../../../shared/team/conversation-filter";
import type { Db } from "../../lib/db";

// A list shows this many, filtered in SQL so an old match is not lost behind recent threads.
const LIST_SIZE = 90;

// The newest message still standing was written by the thread's owner: the team owes an answer.
const isAwaitingAnswer = sql`(select ${messages.authorId} from ${messages} where ${messages.conversationId} = ${conversations.id} and ${messages.deletedAt} is null order by ${messages.createdAt} desc limit 1) = ${conversations.ownerId}`;

function stateCondition(state: TeamConversationFilter["state"]) {
  if (state === "archived") {
    return isNotNull(conversations.archivedAt);
  }

  return state === "awaiting"
    ? and(isNull(conversations.archivedAt), eq(conversations.type, "support"), isAwaitingAnswer)
    : undefined;
}

export async function filteredConversationIds(db: Db, { type, state }: TeamConversationFilter) {
  const rows = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(
      and(
        type ? eq(conversations.type, type) : undefined,
        stateCondition(state),
        state === "deleted" ? isNotNull(conversations.deletedAt) : isNull(conversations.deletedAt),
      ),
    )
    .orderBy(desc(conversations.lastMessageAt))
    .limit(LIST_SIZE);

  return rows.map((row) => row.id);
}
