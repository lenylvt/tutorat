import { eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";

import { formatDay } from "../../../shared/calendar/format-day";
import {
  conversationMembers,
  conversations,
  groups,
  lessons,
  messages,
  subjects,
  users,
} from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";
import { isLeavable } from "./conversation-entitlement";

/** Conversations with a readable title, their last message and whether the viewer has unread ones. */
export async function summarizeConversations(
  db: Db,
  conversationIds: ReadonlyArray<string>,
  viewerId: string,
) {
  if (conversationIds.length === 0) {
    return [];
  }

  const ids = [...conversationIds].slice(0, 90);

  const rows = await db
    .select({
      conversation: conversations,
      groupName: groups.name,
      lessonDate: lessons.date,
      subjectName: subjects.name,
      ownerName: users.name,
    })
    .from(conversations)
    .leftJoin(groups, eq(groups.id, conversations.groupId))
    .leftJoin(lessons, eq(lessons.id, conversations.lessonId))
    .leftJoin(subjects, eq(subjects.id, lessons.subjectId))
    .leftJoin(users, eq(users.id, conversations.ownerId))
    .where(inArray(conversations.id, ids));

  const members = await db
    .select({
      conversationId: conversationMembers.conversationId,
      userId: users.id,
      name: users.name,
      lastReadAt: conversationMembers.lastReadAt,
    })
    .from(conversationMembers)
    .innerJoin(users, eq(users.id, conversationMembers.userId))
    .where(inArray(conversationMembers.conversationId, ids));

  // One query for every conversation's newest message, each found through the
  // (conversation, date) index; one query per conversation ran up to 90 at each refresh.
  const newest = alias(messages, "newest");

  const lastMessages = await db
    .select({
      id: messages.conversationId,
      body: messages.body,
      createdAt: messages.createdAt,
      authorId: messages.authorId,
      // Aliased: "name" would read as the conversation's own column in a batch.
      authorName: sql<string | null>`${users.name}`.as("author_name"),
    })
    .from(conversations)
    .innerJoin(
      messages,
      eq(
        messages.id,
        sql`(select ${newest.id} from ${messages} ${newest} where ${newest.conversationId} = ${conversations.id} and ${newest.deletedAt} is null order by ${newest.createdAt} desc limit 1)`,
      ),
    )
    .innerJoin(users, eq(users.id, messages.authorId))
    .where(inList(conversations.id, ids));

  return rows
    .map((row) => {
      const { conversation } = row;

      const others = members.filter(
        (member) => member.conversationId === conversation.id && member.userId !== viewerId,
      );

      const me = members.find(
        (member) => member.conversationId === conversation.id && member.userId === viewerId,
      );

      const last = lastMessages.find((entry) => entry.id === conversation.id);

      const isArchived = conversation.archivedAt !== null;
      const isDeleted = conversation.deletedAt !== null;

      const ownerIsListed = members.some(
        (member) =>
          member.conversationId === conversation.id && member.userId === conversation.ownerId,
      );

      const participants = members
        .filter((member) => member.conversationId === conversation.id)
        .map((member) => ({ id: member.userId, name: member.name }));

      // A support thread is about its owner even if they are no longer listed as a member.
      if (conversation.ownerId && row.ownerName && !ownerIsListed) {
        participants.push({ id: conversation.ownerId, name: row.ownerName });
      }

      const titles = {
        lesson: `${row.subjectName ?? "Séance"}${row.lessonDate ? ` · ${formatDay(row.lessonDate)}` : ""}`,
        group: row.groupName ?? "Groupe",
        direct: others.map((member) => member.name).join(", ") || "Conversation",
        support:
          conversation.ownerId === viewerId
            ? "L’équipe du tutorat"
            : `Support · ${row.ownerName ?? ""}`,
      };

      return {
        id: conversation.id,
        type: conversation.type,
        title: titles[conversation.type],
        lessonId: conversation.lessonId,
        groupId: conversation.groupId,
        ownerId: conversation.ownerId,
        lastMessageAt: conversation.lastMessageAt,
        lastMessage: last?.body ?? null,
        lastAuthorName: last?.authorName ?? null,
        isLastMine: last?.authorId === viewerId,
        participants,
        isMember: me !== undefined,
        // Only members have a read mark: the team browsing everyone's threads has none to miss.
        isUnread:
          me !== undefined &&
          conversation.lastMessageAt !== null &&
          last !== undefined &&
          last.authorId !== viewerId &&
          (!me.lastReadAt || conversation.lastMessageAt > me.lastReadAt),
        // Someone wrote to the team and nobody has answered yet.
        isAwaitingTeam:
          !isArchived &&
          !isDeleted &&
          conversation.type === "support" &&
          last !== undefined &&
          last.authorId === conversation.ownerId,
        isLeavable: me !== undefined && !isDeleted && isLeavable(conversation),
        isArchived,
        isDeleted,
      };
    })
    .toSorted((a, b) => (b.lastMessageAt?.getTime() ?? 0) - (a.lastMessageAt?.getTime() ?? 0));
}
