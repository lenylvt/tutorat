import { and, eq } from "drizzle-orm";

import { groupMembers, groups, lessonStudents, lessons } from "../../../shared/db/schema";
import type { conversations } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";

type ConversationRow = typeof conversations.$inferSelect;

/** Lesson and group chats someone may leave: the people of the lesson or group, nobody else. */
export function isLeavable(conversation: ConversationRow) {
  return conversation.type === "lesson" || conversation.type === "group";
}

/**
 * Whether the person belongs in a lesson or group chat they left: its tutor, a student still
 * seated, or a member who accepted. Opening the chat again from the lesson or group brings them back.
 */
export async function isEntitledTo(db: Db, userId: string, conversation: ConversationRow) {
  if (conversation.type === "lesson" && conversation.lessonId) {
    const [lesson] = await db
      .select({ tutorId: lessons.tutorId })
      .from(lessons)
      .where(eq(lessons.id, conversation.lessonId));

    if (lesson?.tutorId === userId) {
      return true;
    }

    const [seat] = await db
      .select({ studentId: lessonStudents.studentId })
      .from(lessonStudents)
      .where(
        and(
          eq(lessonStudents.lessonId, conversation.lessonId),
          eq(lessonStudents.studentId, userId),
          eq(lessonStudents.isCancelled, false),
        ),
      );

    return seat !== undefined;
  }

  if (conversation.type === "group" && conversation.groupId) {
    const [group] = await db
      .select({ tutorId: groups.tutorId })
      .from(groups)
      .where(eq(groups.id, conversation.groupId));

    if (group?.tutorId === userId) {
      return true;
    }

    const [member] = await db
      .select({ status: groupMembers.status })
      .from(groupMembers)
      .where(
        and(eq(groupMembers.groupId, conversation.groupId), eq(groupMembers.studentId, userId)),
      );

    return member?.status === "accepted";
  }

  return false;
}
