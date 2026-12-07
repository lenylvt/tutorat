import { and, eq, gte, lte } from "drizzle-orm";

import { addDays } from "../../../shared/calendar/iso-date";
import { parisDate, parisTime } from "../../../shared/calendar/paris-time";
import { lessonStudents, lessons, rooms } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { notify } from "../notifications/notify";

const EVENING_REMINDER_TIME = "18:00";

/** The evening before (from 18 h) and one hour before, to everyone in the lesson. */
export async function sendReminders(env: Env, db: Db) {
  const now = new Date();
  const today = parisDate(now);

  const calendar = await loadSchoolCalendar(db);

  const upcoming = await db
    .select({ lesson: lessons, roomName: rooms.name })
    .from(lessons)
    .leftJoin(rooms, eq(rooms.id, lessons.roomId))
    .where(
      and(
        eq(lessons.status, "scheduled"),
        gte(lessons.date, today),
        lte(lessons.date, addDays(today, 1)),
      ),
    );

  for (const { lesson, roomName } of upcoming) {
    const times = calendar.timesOf(lesson, lesson.periodCount);

    if (!times) {
      continue;
    }

    const isEveningBefore =
      lesson.date === addDays(today, 1) &&
      parisTime(now) >= EVENING_REMINDER_TIME &&
      !lesson.remindedDayBeforeAt;

    const minutesLeft = (times.startsAt.getTime() - now.getTime()) / 60_000;
    const isHourBefore = minutesLeft > 0 && minutesLeft <= 60 && !lesson.remindedHourBeforeAt;

    if (!isEveningBefore && !isHourBefore) {
      continue;
    }

    const students = await db
      .select({ id: lessonStudents.studentId })
      .from(lessonStudents)
      .where(and(eq(lessonStudents.lessonId, lesson.id), eq(lessonStudents.isCancelled, false)));

    await db
      .update(lessons)
      .set(isHourBefore ? { remindedHourBeforeAt: now } : { remindedDayBeforeAt: now })
      .where(eq(lessons.id, lesson.id));

    await notify(env, db, [lesson.tutorId, ...students.map((student) => student.id)], "reminder", {
      title: isHourBefore ? "Séance dans moins d’une heure" : "Séance demain",
      body: `${parisTime(times.startsAt).replace(":", " h ")}${roomName ? ` · ${roomName}` : ""}`,
      link: `/seances/${lesson.id}`,
    });
  }
}
