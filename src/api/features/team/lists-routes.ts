import { and, asc, count, desc, eq, gte, inArray, lte } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { addDays } from "../../../shared/calendar/iso-date";
import { isoDateSchema } from "../../../shared/calendar/iso-date";
import { parisDate } from "../../../shared/calendar/paris-time";
import { CONVERSATION_TYPES, REQUEST_STATUSES } from "../../../shared/db/column-values";
import {
  chapters,
  classes,
  conversations,
  groupMembers,
  groups,
  lessons,
  reports,
  requestSlots,
  requests,
  subjects,
  users,
} from "../../../shared/db/schema";
import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import { inBatches } from "../../lib/in-batches";
import { requireTeam } from "../../lib/require-team";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { validate } from "../../lib/validate";
import { summarizeConversations } from "../conversations/conversation-summaries";
import { loadLessonCards } from "../lessons/lesson-cards";

const rangeSchema = z.object({ from: isoDateSchema.optional(), to: isoDateSchema.optional() });
const requestFilterSchema = z.object({ status: z.enum(REQUEST_STATUSES).optional() });
const conversationFilterSchema = z.object({ type: z.enum(CONVERSATION_TYPES).optional() });

/** The team's filterable lists: lessons, requests, groups, conversations, reports. */
export const teamListRoutes = new Hono<AppEnv>()
  .get("/lessons", validate("query", rangeSchema), async (c) => {
    requireTeam(c);

    const db = c.get("db");
    const query = c.req.valid("query");
    const from = query.from ?? addDays(parisDate(new Date()), -7);
    const to = query.to ?? addDays(from, 21);

    const rows = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(and(gte(lessons.date, from), lte(lessons.date, to)))
      .limit(400);

    return c.json(
      await loadLessonCards(
        db,
        await loadSchoolCalendar(db),
        rows.map((row) => row.id),
      ),
    );
  })
  .get("/requests", validate("query", requestFilterSchema), async (c) => {
    requireTeam(c);

    const db = c.get("db");
    const { status } = c.req.valid("query");

    const rows = await db
      .select({
        request: requests,
        studentName: users.name,
        classCode: classes.code,
        chapterTitle: chapters.title,
        subjectName: subjects.name,
      })
      .from(requests)
      .innerJoin(users, eq(users.id, requests.studentId))
      .leftJoin(classes, eq(classes.id, users.classId))
      .innerJoin(chapters, eq(chapters.id, requests.chapterId))
      .innerJoin(subjects, eq(subjects.id, chapters.subjectId))
      .where(status ? eq(requests.status, status) : undefined)
      .orderBy(desc(requests.createdAt))
      .limit(300);

    const ids = rows.map((row) => row.request.id);

    // The slots themselves: the team hands a request over on one of them, or changes them.
    const slots = await inBatches(ids, async (slice) =>
      db
        .select()
        .from(requestSlots)
        .where(inArray(requestSlots.requestId, slice))
        .orderBy(asc(requestSlots.date), asc(requestSlots.periodNumber)),
    );

    const targetIds = [
      ...new Set(
        rows.flatMap((row) => (row.request.targetTutorId ? [row.request.targetTutorId] : [])),
      ),
    ];

    const targets = await inBatches(targetIds, async (slice) =>
      db.select({ id: users.id, name: users.name }).from(users).where(inArray(users.id, slice)),
    );

    return c.json(
      rows.map((row) => {
        const own = slots
          .filter((slot) => slot.requestId === row.request.id)
          .map((slot) => ({ date: slot.date, periodNumber: slot.periodNumber }));

        return {
          ...row.request,
          studentName: row.studentName,
          classCode: row.classCode,
          chapterTitle: row.chapterTitle,
          subjectName: row.subjectName,
          slotCount: own.length > 0 ? own.length : null,
          slots: own,
          targetTutorName:
            targets.find((target) => target.id === row.request.targetTutorId)?.name ?? null,
        };
      }),
    );
  })
  .get("/groups", async (c) => {
    requireTeam(c);

    const db = c.get("db");

    const rows = await db
      .select({ group: groups, tutorName: users.name, subjectName: subjects.name })
      .from(groups)
      .innerJoin(users, eq(users.id, groups.tutorId))
      .innerJoin(subjects, eq(subjects.id, groups.subjectId))
      .orderBy(desc(groups.createdAt));

    const members = await db
      .select({ groupId: groupMembers.groupId, total: count() })
      .from(groupMembers)
      .where(eq(groupMembers.status, "accepted"))
      .groupBy(groupMembers.groupId);

    return c.json(
      rows.map((row) => ({
        ...row.group,
        tutorName: row.tutorName,
        subjectName: row.subjectName,
        memberCount: members.find((member) => member.groupId === row.group.id)?.total ?? 0,
      })),
    );
  })
  .get("/conversations", validate("query", conversationFilterSchema), async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");
    const { type } = c.req.valid("query");

    const rows = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(type ? eq(conversations.type, type) : undefined)
      .orderBy(desc(conversations.lastMessageAt))
      .limit(90);

    return c.json(
      await summarizeConversations(
        db,
        rows.map((row) => row.id),
        viewer.id,
      ),
    );
  })
  .get("/reports", async (c) => {
    requireTeam(c);

    const rows = await c
      .get("db")
      .select({ report: reports, authorName: users.name })
      .from(reports)
      .innerJoin(users, eq(users.id, reports.authorId))
      .orderBy(desc(reports.createdAt))
      .limit(200);

    return c.json(rows.map((row) => ({ ...row.report, authorName: row.authorName })));
  })
  .post("/reports/:id/resolve", async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");
    const id = c.req.param("id");

    await db
      .update(reports)
      .set({ status: "resolved", resolvedById: viewer.id })
      .where(eq(reports.id, id));

    await audit(db, viewer.id, { action: "report.resolve", targetType: "report", targetId: id });

    return c.body(null, 204);
  })
  .post("/reports/:id/reopen", async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");
    const id = c.req.param("id");

    await db.update(reports).set({ status: "open", resolvedById: null }).where(eq(reports.id, id));

    await audit(db, viewer.id, { action: "report.reopen", targetType: "report", targetId: id });

    return c.body(null, 204);
  });
