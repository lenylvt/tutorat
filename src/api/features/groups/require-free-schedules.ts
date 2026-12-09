import { HTTPException } from "hono/http-exception";

import { formatDay } from "../../../shared/calendar/format-day";
import { scheduleClash } from "../../../shared/calendar/schedule-clash";
import type { groupScheduleSchema } from "../../../shared/groups";
import type { z } from "zod";
import type { Db } from "../../lib/db";
import type { SchoolCalendarData } from "../../lib/schedule/school-calendar";
import { tutorBusyLessons } from "./tutor-busy-lessons";

/** Refuses a schedule that lands on one of the tutor's lessons; the team gets no exception. */
export async function requireFreeSchedules(
  db: Db,
  calendar: SchoolCalendarData,
  tutorId: string,
  groupId: string | null,
  schedules: ReadonlyArray<z.infer<typeof groupScheduleSchema>>,
) {
  const busy = await tutorBusyLessons(db, tutorId, groupId);

  for (const schedule of schedules) {
    const clash = scheduleClash(schedule, busy, calendar.weekOf);

    if (clash) {
      throw new HTTPException(409, {
        message: `Le tuteur a déjà une séance le ${formatDay(clash.date)} à cette heure.`,
      });
    }
  }
}
