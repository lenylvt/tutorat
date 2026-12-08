import { and, count, desc, eq, gte, isNull, lte } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { addDays, mondayOf } from "../../../shared/calendar/iso-date";
import { parisDate } from "../../../shared/calendar/paris-time";
import {
  alerts,
  chapters,
  classes,
  lessons,
  reports,
  requests,
  subjects,
  users,
} from "../../../shared/db/schema";
import type { AppEnv } from "../../lib/app-env";
import { inList } from "../../lib/in-list";
import { requireTeam } from "../../lib/require-team";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { getSettings } from "../../lib/settings";
import { validate } from "../../lib/validate";
import { loadLessonCards } from "../lessons/lesson-cards";
import { loadOpenAlerts } from "./open-alerts";

// The dashboard lists at most 50 alerts, so "Tout traiter" never sends more.
const resolveAlertsSchema = z.object({ ids: z.array(z.string().min(1)).min(1).max(50) });

export const teamDashboardRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    requireTeam(c);

    const db = c.get("db");

    const settings = await getSettings(db);

    const today = parisDate(new Date());
    const monday = mondayOf(today);
    const monthAgo = new Date(Date.now() - 30 * 86_400_000);

    const weekIds = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(
        and(
          gte(lessons.date, monday),
          lte(lessons.date, addDays(monday, 6)),
          eq(lessons.status, "scheduled"),
        ),
      );

    const unanswered = await db
      .select({
        id: requests.id,
        createdAt: requests.createdAt,
        studentId: users.id,
        studentName: users.name,
        classCode: classes.code,
        chapterId: chapters.id,
        chapterTitle: chapters.title,
        subjectName: subjects.name,
      })
      .from(requests)
      .innerJoin(users, eq(users.id, requests.studentId))
      .leftJoin(classes, eq(classes.id, users.classId))
      .innerJoin(chapters, eq(chapters.id, requests.chapterId))
      .innerJoin(subjects, eq(subjects.id, chapters.subjectId))
      .where(
        and(
          eq(requests.status, "open"),
          lte(requests.createdAt, new Date(Date.now() - settings.unansweredAlertHours * 3_600_000)),
        ),
      )
      .orderBy(requests.createdAt)
      .limit(50);

    const topChapters = await db
      .select({
        id: chapters.id,
        title: chapters.title,
        subjectName: subjects.name,
        total: count(),
      })
      .from(requests)
      .innerJoin(chapters, eq(chapters.id, requests.chapterId))
      .innerJoin(subjects, eq(subjects.id, chapters.subjectId))
      .where(gte(requests.createdAt, monthAgo))
      .groupBy(chapters.id)
      .orderBy(desc(count()))
      .limit(8);

    const topTutors = await db
      .select({ id: users.id, name: users.name, total: count() })
      .from(lessons)
      .innerJoin(users, eq(users.id, lessons.tutorId))
      .where(and(gte(lessons.createdAt, monthAgo), eq(lessons.status, "scheduled")))
      .groupBy(users.id)
      .orderBy(desc(count()))
      .limit(8);

    // Group lessons whose room was taken: they sit in the default room until someone places them.
    const roomPendingIds = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(
        and(
          gte(lessons.date, today),
          eq(lessons.isRoomPending, true),
          eq(lessons.status, "scheduled"),
        ),
      )
      .orderBy(lessons.date, lessons.periodNumber)
      .limit(20);

    const calendar = await loadSchoolCalendar(db);

    return c.json({
      weekLessons: await loadLessonCards(
        db,
        calendar,
        weekIds.map((row) => row.id),
      ),
      roomPending: await loadLessonCards(
        db,
        calendar,
        roomPendingIds.map((row) => row.id),
      ),
      unanswered,
      alerts: await loadOpenAlerts(db),
      topChapters,
      topTutors,
      openReports:
        (await db.select({ total: count() }).from(reports).where(eq(reports.status, "open")))[0]
          ?.total ?? 0,
    });
  })
  .post("/alerts/resolve", validate("json", resolveAlertsSchema), async (c) => {
    requireTeam(c);

    await c
      .get("db")
      .update(alerts)
      .set({ resolvedAt: new Date() })
      .where(and(inList(alerts.id, c.req.valid("json").ids), isNull(alerts.resolvedAt)));

    return c.body(null, 204);
  })
  // The undo of the toast after "resolve": the same alerts come back.
  .post("/alerts/reopen", validate("json", resolveAlertsSchema), async (c) => {
    requireTeam(c);

    await c
      .get("db")
      .update(alerts)
      .set({ resolvedAt: null })
      .where(inList(alerts.id, c.req.valid("json").ids));

    return c.body(null, 204);
  });
