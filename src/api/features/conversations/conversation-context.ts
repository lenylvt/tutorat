import { eq } from "drizzle-orm";

import type { conversations } from "../../../shared/db/schema";
import { classes, groups, users } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { loadLessonCards } from "../lessons/lesson-cards";

type Conversation = typeof conversations.$inferSelect;

async function lessonContext(db: Db, lessonId: string) {
  const [card] = await loadLessonCards(db, await loadSchoolCalendar(db), [lessonId]);

  if (!card) {
    return null;
  }

  return {
    id: card.id,
    date: card.date,
    startsAt: card.startsAt,
    endsAt: card.endsAt,
    status: card.status,
    roomName: card.roomName,
    chapterTitle: card.chapterTitle,
    tutor: card.tutor,
  };
}

async function groupContext(db: Db, groupId: string) {
  const [group] = await db
    .select({ id: groups.id, name: groups.name, tutorName: users.name })
    .from(groups)
    .innerJoin(users, eq(users.id, groups.tutorId))
    .where(eq(groups.id, groupId));

  return group ?? null;
}

async function ownerContext(db: Db, ownerId: string) {
  const [owner] = await db
    .select({ id: users.id, name: users.name, classCode: classes.code })
    .from(users)
    .leftJoin(classes, eq(classes.id, users.classId))
    .where(eq(users.id, ownerId));

  return owner ?? null;
}

/** What the conversation is about, for the line under its title. */
export async function loadConversationContext(db: Db, conversation: Conversation) {
  return {
    lesson: conversation.lessonId ? await lessonContext(db, conversation.lessonId) : null,
    group: conversation.groupId ? await groupContext(db, conversation.groupId) : null,
    supportOwner:
      conversation.type === "support" && conversation.ownerId
        ? await ownerContext(db, conversation.ownerId)
        : null,
  };
}
