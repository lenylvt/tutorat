import { and, desc, eq, or } from "drizzle-orm";

import {
  auditLog,
  availabilities,
  cancellations,
  chapters,
  groupMembers,
  groups,
  lessonStudents,
  lessons,
  reports,
  requests,
  subjects,
  suspensions,
  tutorChapters,
  users,
} from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { loadViewer } from "../../lib/viewer";
import { summarizeConversations } from "../conversations/conversation-summaries";
import { recentConversationIds } from "../conversations/recent-conversation-ids";
import { loadLessonCards } from "../lessons/lesson-cards";
import { inList } from "../../lib/in-list";

/** A person's whole file for the team: everything that touches them, each item linkable. */
export async function loadPersonFile(db: Db, userId: string, viewerId: string) {
  const person = await loadViewer(db, userId);

  if (!person) {
    return null;
  }

  const asStudent = await db
    .select({ id: lessonStudents.lessonId })
    .from(lessonStudents)
    .where(eq(lessonStudents.studentId, userId));

  const lessonRows = await db
    .select({ id: lessons.id })
    .from(lessons)
    .where(
      or(
        eq(lessons.tutorId, userId),
        inList(
          lessons.id,
          asStudent.map((row) => row.id),
        ),
      ),
    )
    .orderBy(desc(lessons.date))
    .limit(80);

  return {
    person,
    availabilities: await db
      .select()
      .from(availabilities)
      .where(eq(availabilities.tutorId, userId)),
    chapters: await db
      .select({
        id: chapters.id,
        title: chapters.title,
        level: chapters.level,
        subjectName: subjects.name,
      })
      .from(tutorChapters)
      .innerJoin(chapters, eq(chapters.id, tutorChapters.chapterId))
      .innerJoin(subjects, eq(subjects.id, chapters.subjectId))
      .where(eq(tutorChapters.tutorId, userId)),
    lessons: await loadLessonCards(
      db,
      await loadSchoolCalendar(db),
      lessonRows.map((row) => row.id),
    ),
    requests: await db
      .select({
        id: requests.id,
        status: requests.status,
        createdAt: requests.createdAt,
        chapterTitle: chapters.title,
      })
      .from(requests)
      .innerJoin(chapters, eq(chapters.id, requests.chapterId))
      .where(eq(requests.studentId, userId))
      .orderBy(desc(requests.createdAt))
      .limit(50),
    groups: await db
      .selectDistinct({ id: groups.id, name: groups.name, tutorId: groups.tutorId })
      .from(groups)
      .leftJoin(groupMembers, eq(groupMembers.groupId, groups.id))
      .where(or(eq(groups.tutorId, userId), eq(groupMembers.studentId, userId))),
    conversations: await summarizeConversations(
      db,
      await recentConversationIds(db, userId),
      viewerId,
    ),
    cancellations: await db
      .select()
      .from(cancellations)
      .where(eq(cancellations.userId, userId))
      .orderBy(desc(cancellations.createdAt))
      .limit(50),
    reports: await db
      .select()
      .from(reports)
      .where(eq(reports.authorId, userId))
      .orderBy(desc(reports.createdAt))
      .limit(50),
    suspensions: await db
      .select({ suspension: suspensions, createdByName: users.name })
      .from(suspensions)
      .innerJoin(users, eq(users.id, suspensions.createdById))
      .where(eq(suspensions.userId, userId))
      .orderBy(desc(suspensions.createdAt)),
    journal: await db
      .select({ entry: auditLog, actorName: users.name })
      .from(auditLog)
      .leftJoin(users, eq(users.id, auditLog.actorId))
      .where(and(eq(auditLog.targetType, "user"), eq(auditLog.targetId, userId)))
      .orderBy(desc(auditLog.createdAt))
      .limit(50),
  };
}
