import { and, asc, eq, gte, or } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { buildIcs } from "../../../shared/calendar/ics";
import { addDays } from "../../../shared/calendar/iso-date";
import { lessonIcsEvent } from "../../../shared/calendar/lesson-ics-event";
import { parisDate } from "../../../shared/calendar/paris-time";
import { calendarFeeds, lessonStudents, lessons } from "../../../shared/db/schema";
import type { AppEnv } from "../../lib/app-env";
import { bytesToBase64Url } from "../../lib/base64-url";
import { inList } from "../../lib/in-list";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { requireViewer } from "../../lib/viewer";
import { loadLessonCards } from "../lessons/lesson-cards";

const FEED_FILE = /^(?<token>[\w-]{20,})\.ics$/u;
// A month back keeps last week's lessons visible; older ones would only fill the file.
const PAST_DAYS = 30;
const MAX_LESSONS = 300;

function feedUrl(requestUrl: string, token: string) {
  return `${new URL(requestUrl).origin}/api/agenda/feeds/${token}.ics`;
}

export const agendaRoutes = new Hono<AppEnv>()
  .get("/feed", async (c) => {
    const viewer = requireViewer(c);

    const [feed] = await c
      .get("db")
      .select({ token: calendarFeeds.token })
      .from(calendarFeeds)
      .where(eq(calendarFeeds.userId, viewer.id));

    return c.json({ url: feed ? feedUrl(c.req.url, feed.token) : null });
  })
  // A new address each time: the old one stops working, which is how a leaked link is shut.
  .post("/feed", async (c) => {
    const viewer = requireViewer(c);
    const token = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));

    await c
      .get("db")
      .insert(calendarFeeds)
      .values({ userId: viewer.id, token })
      .onConflictDoUpdate({
        target: calendarFeeds.userId,
        set: { token, createdAt: new Date() },
      });

    return c.json({ url: feedUrl(c.req.url, token) }, 201);
  })
  .delete("/feed", async (c) => {
    const viewer = requireViewer(c);

    await c.get("db").delete(calendarFeeds).where(eq(calendarFeeds.userId, viewer.id));

    return c.body(null, 204);
  })
  // Read by calendar apps, which carry no session: the secret token is the access.
  .get("/feeds/:file", async (c) => {
    const token = FEED_FILE.exec(c.req.param("file"))?.groups?.token;
    const db = c.get("db");

    const [feed] = token
      ? await db
          .select({ userId: calendarFeeds.userId })
          .from(calendarFeeds)
          .where(eq(calendarFeeds.token, token))
      : [];

    if (!feed) {
      throw new HTTPException(404, { message: "Agenda introuvable." });
    }

    const seats = await db
      .select({ id: lessonStudents.lessonId })
      .from(lessonStudents)
      .where(eq(lessonStudents.studentId, feed.userId));

    const rows = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(
        and(
          or(
            eq(lessons.tutorId, feed.userId),
            inList(
              lessons.id,
              seats.map((seat) => seat.id),
            ),
          ),
          gte(lessons.date, addDays(parisDate(new Date()), -PAST_DAYS)),
        ),
      )
      .orderBy(asc(lessons.date))
      .limit(MAX_LESSONS);

    const cards = await loadLessonCards(
      db,
      await loadSchoolCalendar(db),
      rows.map((row) => row.id),
    );

    const appUrl = new URL(c.req.url).origin;

    const events = cards.flatMap((card) => lessonIcsEvent(card, feed.userId, appUrl) ?? []);

    return c.body(buildIcs("Tutorat", events, new Date()), 200, {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "private, max-age=900",
    });
  });
