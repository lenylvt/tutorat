import { and, eq, inArray, isNull } from "drizzle-orm";

import {
  conversationMembers,
  conversations,
  fileLinks,
  groupMembers,
  groups,
  lessonStudents,
  lessons,
  messages,
  requests,
  tutorChapters,
} from "../../../shared/db/schema";
import { canTutor, isTeam } from "../../../shared/roles";
import type { Db } from "../../lib/db";
import type { Viewer } from "../../lib/viewer";
import { isVisibleTo } from "../requests/request-visibility";

// A request's files help a tutor decide: whoever has it in their inbox, or took it, may open them.
async function canSeeRequest(db: Db, viewer: Viewer, requestId: string) {
  const [request] = await db.select().from(requests).where(eq(requests.id, requestId));

  if (!request) {
    return false;
  }

  if (request.lessonId) {
    const [lesson] = await db.select().from(lessons).where(eq(lessons.id, request.lessonId));

    return lesson?.tutorId === viewer.id;
  }

  if (request.status !== "open" || !canTutor(viewer.roles)) {
    return false;
  }

  const [teaches] = await db
    .select()
    .from(tutorChapters)
    .where(
      and(eq(tutorChapters.tutorId, viewer.id), eq(tutorChapters.chapterId, request.chapterId)),
    );

  return teaches !== undefined && isVisibleTo(request, viewer.id, new Date());
}

/**
 * A file is readable by its owner, the team, anyone in a lesson, group or chat it is attached to,
 * and the tutors a request it is attached to is offered to.
 */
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

    if (link.targetType === "request" && (await canSeeRequest(db, viewer, link.targetId))) {
      return true;
    }

    if (link.targetType === "message") {
      // A deleted message, or one of a deleted conversation, no longer opens its files.
      const [message] = await db
        .select({ conversationId: messages.conversationId })
        .from(messages)
        .innerJoin(conversations, eq(conversations.id, messages.conversationId))
        .where(
          and(
            eq(messages.id, link.targetId),
            isNull(messages.deletedAt),
            isNull(conversations.deletedAt),
          ),
        );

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
