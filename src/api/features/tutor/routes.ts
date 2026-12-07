import { and, asc, eq, gte, inArray } from "drizzle-orm";
import { Hono } from "hono";

import { parisDate } from "../../../shared/calendar/paris-time";
import {
  availabilities,
  availabilityExceptions,
  chapters,
  tutorChapters,
  tutorSubjects,
} from "../../../shared/db/schema";
import {
  availabilitiesSchema,
  availabilityExceptionSchema,
  tutorChaptersSchema,
} from "../../../shared/tutor";
import type { AppEnv } from "../../lib/app-env";
import { validate } from "../../lib/validate";
import { requireRole } from "../../lib/viewer";

export const tutorRoutes = new Hono<AppEnv>()
  .get("/chapters", async (c) => {
    const viewer = requireRole(c, "tutor");

    const rows = await c
      .get("db")
      .select({ chapterId: tutorChapters.chapterId })
      .from(tutorChapters)
      .where(eq(tutorChapters.tutorId, viewer.id));

    return c.json(rows.map((row) => row.chapterId));
  })
  .put("/chapters", validate("json", tutorChaptersSchema), async (c) => {
    const viewer = requireRole(c, "tutor");
    const db = c.get("db");
    const { chapterIds } = c.req.valid("json");

    await db.delete(tutorChapters).where(eq(tutorChapters.tutorId, viewer.id));

    await db.delete(tutorSubjects).where(eq(tutorSubjects.tutorId, viewer.id));

    for (let start = 0; start < chapterIds.length; start += 40) {
      const batch = chapterIds.slice(start, start + 40);

      const known = await db
        .select({ id: chapters.id, subjectId: chapters.subjectId })
        .from(chapters)
        .where(inArray(chapters.id, batch));

      if (known.length > 0) {
        await db
          .insert(tutorChapters)
          .values(known.map((chapter) => ({ tutorId: viewer.id, chapterId: chapter.id })));

        await db
          .insert(tutorSubjects)
          .values(known.map((chapter) => ({ tutorId: viewer.id, subjectId: chapter.subjectId })))
          .onConflictDoNothing();
      }
    }

    return c.body(null, 204);
  })
  .get("/availabilities", async (c) => {
    const viewer = requireRole(c, "tutor");
    const db = c.get("db");

    const slots = await db
      .select({
        dayOfWeek: availabilities.dayOfWeek,
        periodNumber: availabilities.periodNumber,
        week: availabilities.week,
      })
      .from(availabilities)
      .where(eq(availabilities.tutorId, viewer.id));

    const exceptions = await db
      .select()
      .from(availabilityExceptions)
      .where(
        and(
          eq(availabilityExceptions.tutorId, viewer.id),
          gte(availabilityExceptions.date, parisDate(new Date())),
        ),
      )
      .orderBy(asc(availabilityExceptions.date));

    return c.json({ slots, exceptions });
  })
  .put("/availabilities", validate("json", availabilitiesSchema), async (c) => {
    const viewer = requireRole(c, "tutor");
    const db = c.get("db");
    const { slots } = c.req.valid("json");

    await db.delete(availabilities).where(eq(availabilities.tutorId, viewer.id));

    for (let start = 0; start < slots.length; start += 20) {
      await db
        .insert(availabilities)
        .values(slots.slice(start, start + 20).map((slot) => ({ tutorId: viewer.id, ...slot })))
        .onConflictDoNothing();
    }

    return c.body(null, 204);
  })
  .post("/exceptions", validate("json", availabilityExceptionSchema), async (c) => {
    const viewer = requireRole(c, "tutor");

    const [exception] = await c
      .get("db")
      .insert(availabilityExceptions)
      .values({ tutorId: viewer.id, ...c.req.valid("json") })
      .returning();

    return c.json(exception, 201);
  })
  .delete("/exceptions/:id", async (c) => {
    const viewer = requireRole(c, "tutor");

    await c
      .get("db")
      .delete(availabilityExceptions)
      .where(
        and(
          eq(availabilityExceptions.id, c.req.param("id")),
          eq(availabilityExceptions.tutorId, viewer.id),
        ),
      );

    return c.body(null, 204);
  });
