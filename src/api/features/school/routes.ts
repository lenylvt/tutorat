import { asc, eq } from "drizzle-orm";
import { Hono } from "hono";

import { chapters, classes, languages, rooms, subjects } from "../../../shared/db/schema";
import type { AppEnv } from "../../lib/app-env";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { requireViewer } from "../../lib/viewer";

/** The school's reference data every screen reads: classes, programmes, bell schedule, calendar. */
export const schoolRoutes = new Hono<AppEnv>().get("/", async (c) => {
  requireViewer(c);

  const db = c.get("db");

  const calendar = await loadSchoolCalendar(db);

  return c.json({
    classes: await db.select().from(classes).orderBy(asc(classes.position), asc(classes.name)),
    subjects: await db.select().from(subjects).orderBy(asc(subjects.position), asc(subjects.name)),
    chapters: await db.select().from(chapters).orderBy(asc(chapters.position)),
    languages: await db.select().from(languages).orderBy(asc(languages.position)),
    rooms: await db.select().from(rooms).where(eq(rooms.active, true)).orderBy(asc(rooms.name)),
    periods: calendar.periods,
    year: calendar.year ?? null,
    holidays: calendar.holidays,
  });
});
