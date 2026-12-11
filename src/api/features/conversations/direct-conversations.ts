import { and, eq, isNull, or } from "drizzle-orm";

import {
  conversationMembers,
  conversations,
  lessonStudents,
  lessons,
} from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { createConversation } from "./create-conversation";
import { inList } from "../../lib/in-list";

/** Two people who already had a lesson together may chat directly; others send a chat request. */
export async function haveMet(db: Db, firstId: string, secondId: string) {
  const rows = await db
    .select({ id: lessons.id })
    .from(lessons)
    .innerJoin(lessonStudents, eq(lessonStudents.lessonId, lessons.id))
    .where(
      or(
        and(eq(lessons.tutorId, firstId), eq(lessonStudents.studentId, secondId)),
        and(eq(lessons.tutorId, secondId), eq(lessonStudents.studentId, firstId)),
      ),
    )
    .limit(1);

  return rows.length > 0;
}

export async function findOrCreateDirect(db: Db, firstId: string, secondId: string) {
  const mine = await db
    .select({ id: conversationMembers.conversationId })
    .from(conversationMembers)
    .innerJoin(conversations, eq(conversations.id, conversationMembers.conversationId))
    .where(
      and(
        eq(conversationMembers.userId, firstId),
        eq(conversations.type, "direct"),
        // A deleted chat stays hidden: the two of them start a new one.
        isNull(conversations.deletedAt),
      ),
    );

  const shared = mine.length
    ? await db
        .select({ id: conversationMembers.conversationId })
        .from(conversationMembers)
        .where(
          and(
            eq(conversationMembers.userId, secondId),
            inList(
              conversationMembers.conversationId,
              mine.map((row) => row.id),
            ),
          ),
        )
    : [];

  return (
    shared[0]?.id ?? createConversation(db, { type: "direct", memberIds: [firstId, secondId] })
  );
}
