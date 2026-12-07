import { and, eq, inArray } from "drizzle-orm";

import {
  conversationMembers,
  fileLinks,
  groupMembers,
  groups,
  lessonStudents,
  lessons,
  messages,
} from "../../../shared/db/schema";
import { isTeam } from "../../../shared/roles";
import type { Db } from "../../lib/db";
import type { Viewer } from "../../lib/viewer";

/** A file is readable by its owner, the team, and anyone in a lesson, group or chat it is attached to. */
export async function canReadFile(db: Db, viewer: Viewer, file: { id: string; ownerId: string }) {
  if (file.ownerId === viewer.id || isTeam(viewer.roles)) {
    return true;
  }

  const links = await db.select().from(fileLinks).where(eq(fileLinks.fileId, file.id));

  for (const link of links) {
    if (link.targetType === "lesson") {
      const [lesson] = await db.select().from(lessons).where(eq(lessons.id, link.targetId));

      const [seat] = await db
        .select()
        .from(lessonStudents)
        .where(
          and(eq(lessonStudents.lessonId, link.targetId), eq(lessonStudents.studentId, viewer.id)),
        );

      if (lesson?.tutorId === viewer.id || seat) {
        return true;
      }
    }

    if (link.targetType === "group") {
      const [group] = await db.select().from(groups).where(eq(groups.id, link.targetId));

      const [member] = await db
        .select()
        .from(groupMembers)
        .where(
          and(
            eq(groupMembers.groupId, link.targetId),
            eq(groupMembers.studentId, viewer.id),
            eq(groupMembers.status, "accepted"),
          ),
        );

      if (group?.tutorId === viewer.id || member) {
        return true;
      }
    }

    if (link.targetType === "message") {
      const [message] = await db.select().from(messages).where(eq(messages.id, link.targetId));

      const memberships = message
        ? await db
            .select()
            .from(conversationMembers)
            .where(
              and(
                inArray(conversationMembers.conversationId, [message.conversationId]),
                eq(conversationMembers.userId, viewer.id),
              ),
            )
        : [];

      if (memberships.length > 0) {
        return true;
      }
    }
  }

  return false;
}
