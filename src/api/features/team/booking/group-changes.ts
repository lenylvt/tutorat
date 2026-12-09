import { and, eq, gte } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { parisDate } from "../../../../shared/calendar/paris-time";
import { conversations, groupMembers, groups, lessons } from "../../../../shared/db/schema";
import { audit } from "../../../lib/audit";
import type { Db } from "../../../lib/db";
import type { SchoolCalendarData } from "../../../lib/schedule/school-calendar";
import type { Viewer } from "../../../lib/viewer";
import {
  addConversationMembers,
  removeConversationMember,
} from "../../conversations/create-conversation";
import { generateGroupLessons } from "../../groups/generate-lessons";
import { notify } from "../../notifications/notify";
import { requireBookable } from "./lesson-clash";
import { loadLessonStudent, loadLessonTutor } from "./lesson-people";

async function loadGroup(db: Db, groupId: string) {
  const [group] = await db.select().from(groups).where(eq(groups.id, groupId));

  if (!group) {
    throw new HTTPException(404, { message: "Groupe introuvable." });
  }

  return group;
}

async function groupConversationId(db: Db, groupId: string) {
  const [conversation] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(eq(conversations.groupId, groupId));

  return conversation?.id ?? null;
}

/** Hands a group and its coming lessons to another tutor or teacher. */
export async function changeGroupTutor(
  env: Env,
  db: Db,
  calendar: SchoolCalendarData,
  actor: Viewer,
  groupId: string,
  tutorId: string,
) {
  const group = await loadGroup(db, groupId);

  const tutor = await loadLessonTutor(db, tutorId);

  const coming = await db
    .select()
    .from(lessons)
    .where(
      and(
        eq(lessons.groupId, groupId),
        eq(lessons.status, "scheduled"),
        gte(lessons.date, parisDate(new Date())),
      ),
    );

  for (const lesson of coming) {
    await requireBookable(db, calendar, {
      ...lesson,
      tutorId: tutor.id,
      studentIds: [],
      lessonId: lesson.id,
    });
  }

  await db.update(groups).set({ tutorId: tutor.id }).where(eq(groups.id, groupId));

  for (const lesson of coming) {
    await db.update(lessons).set({ tutorId: tutor.id }).where(eq(lessons.id, lesson.id));
  }

  const conversationId = await groupConversationId(db, groupId);

  if (conversationId) {
    await removeConversationMember(db, conversationId, group.tutorId);

    await addConversationMembers(db, conversationId, [tutor.id]);
  }

  await audit(db, actor.id, {
    action: "group.change_tutor",
    targetType: "group",
    targetId: groupId,
    before: { tutorId: group.tutorId },
    after: { tutorId: tutor.id },
  });

  const members = await db
    .select({ studentId: groupMembers.studentId })
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.status, "accepted")));

  return async () => {
    await notify(
      env,
      db,
      [group.tutorId, tutor.id, ...members.map((member) => member.studentId)],
      "lesson_changed",
      {
        title: `Nouveau tuteur pour « ${group.name} »`,
        body: `${tutor.name} suit désormais le groupe et ses prochaines séances.`,
        link: `/groupes/${groupId}`,
      },
    );
  };
}

/** Puts a student in a group at once, seated in its coming lessons, with no invitation to accept. */
export async function addGroupMember(
  env: Env,
  db: Db,
  actor: Viewer,
  groupId: string,
  studentId: string,
) {
  const group = await loadGroup(db, groupId);

  const student = await loadLessonStudent(db, studentId);

  await db
    .insert(groupMembers)
    .values({ groupId, studentId: student.id, status: "accepted" })
    .onConflictDoUpdate({
      target: [groupMembers.groupId, groupMembers.studentId],
      set: { status: "accepted" },
    });

  const conversationId = await groupConversationId(db, groupId);

  if (conversationId) {
    await addConversationMembers(db, conversationId, [student.id]);
  }

  await generateGroupLessons(db, groupId);

  await audit(db, actor.id, {
    action: "group.add_member",
    targetType: "group",
    targetId: groupId,
    after: { studentId: student.id },
  });

  return async () => {
    await notify(env, db, [student.id], "group_invite", {
      title: `Vous êtes dans le groupe « ${group.name} »`,
      body: "L’équipe vous a inscrit, avec ses prochaines séances.",
      link: `/groupes/${groupId}`,
    });

    await notify(env, db, [group.tutorId], "lesson_changed", {
      title: `${student.name} rejoint « ${group.name} »`,
      body: "Ajouté par l’équipe.",
      link: `/groupes/${groupId}`,
    });
  };
}
