import { and, asc, eq, isNull } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import {
  chapters,
  classes,
  conversations,
  groupChapters,
  groupMembers,
  groupSchedules,
  groups,
  lessons,
  subjects,
  users,
} from "../../../shared/db/schema";
import { isTeam } from "../../../shared/roles";
import type { Role } from "../../../shared/roles";
import type { Db } from "../../lib/db";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { linkedFiles } from "../files/file-links";
import { loadLessonCards } from "../lessons/lesson-cards";

/** A group's page: members, chapters, schedules, lessons and files, for its tutor, members or the team. */
export async function loadGroupDetail(
  db: Db,
  id: string,
  viewer: { id: string; roles: ReadonlyArray<Role> },
) {
  const [row] = await db
    .select({ group: groups, subjectName: subjects.name, tutorName: users.name })
    .from(groups)
    .innerJoin(subjects, eq(subjects.id, groups.subjectId))
    .innerJoin(users, eq(users.id, groups.tutorId))
    .where(eq(groups.id, id));

  const members = await db
    .select({
      id: users.id,
      name: users.name,
      classCode: classes.code,
      level: users.level,
      status: groupMembers.status,
    })
    .from(groupMembers)
    .innerJoin(users, eq(users.id, groupMembers.studentId))
    .leftJoin(classes, eq(classes.id, users.classId))
    .where(eq(groupMembers.groupId, id))
    .orderBy(asc(users.name));

  const canSee =
    row &&
    (row.group.tutorId === viewer.id ||
      members.some((member) => member.id === viewer.id && member.status !== "declined") ||
      isTeam(viewer.roles));

  if (!row || !canSee) {
    throw new HTTPException(404, { message: "Groupe introuvable." });
  }

  const lessonRows = await db
    .select({ id: lessons.id })
    .from(lessons)
    .where(eq(lessons.groupId, id))
    .orderBy(asc(lessons.date))
    .limit(80);

  const [conversation] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.groupId, id), isNull(conversations.deletedAt)));

  return {
    ...row.group,
    subjectName: row.subjectName,
    tutorName: row.tutorName,
    isMine: row.group.tutorId === viewer.id,
    canEdit: row.group.tutorId === viewer.id || isTeam(viewer.roles),
    myStatus: members.find((member) => member.id === viewer.id)?.status ?? null,
    members,
    chapters: await db
      .select({ id: chapters.id, title: chapters.title })
      .from(groupChapters)
      .innerJoin(chapters, eq(chapters.id, groupChapters.chapterId))
      .where(eq(groupChapters.groupId, id)),
    schedules: await db.select().from(groupSchedules).where(eq(groupSchedules.groupId, id)),
    lessons: await loadLessonCards(
      db,
      await loadSchoolCalendar(db),
      lessonRows.map((lesson) => lesson.id),
    ),
    files: await linkedFiles(db, "group", [id]),
    conversationId: conversation?.id ?? null,
  };
}
