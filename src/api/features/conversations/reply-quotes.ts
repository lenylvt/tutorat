import { and, eq, isNull } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { messages, users } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";

const EXCERPT_LENGTH = 140;

/** A reply can only answer a message still standing in the same conversation. */
export async function requireReplyTarget(db: Db, conversationId: string, messageId: string) {
  const [target] = await db
    .select({ id: messages.id })
    .from(messages)
    .where(
      and(
        eq(messages.id, messageId),
        eq(messages.conversationId, conversationId),
        isNull(messages.deletedAt),
      ),
    );

  if (!target) {
    throw new HTTPException(400, { message: "Le message auquel vous répondez n’existe plus." });
  }
}

/** What each reply quotes, even when the quoted message is older than what the thread loads. */
export async function loadQuotes(db: Db, thread: ReadonlyArray<{ replyToId: string | null }>) {
  const ids = [...new Set(thread.flatMap((message) => message.replyToId ?? []))];

  const quoted =
    ids.length === 0
      ? []
      : await db
          .select({
            id: messages.id,
            body: messages.body,
            deletedAt: messages.deletedAt,
            authorName: users.name,
          })
          .from(messages)
          .innerJoin(users, eq(users.id, messages.authorId))
          .where(inList(messages.id, ids));

  return (replyToId: string | null) => {
    const found = quoted.find((message) => message.id === replyToId);

    return found
      ? {
          id: found.id,
          authorName: found.authorName,
          body: found.deletedAt ? "" : found.body.slice(0, EXCERPT_LENGTH),
          isDeleted: found.deletedAt !== null,
        }
      : null;
  };
}
