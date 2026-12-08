import { and, asc, eq, gte } from "drizzle-orm";
import { Hono } from "hono";

import { parisDate } from "../../../shared/calendar/paris-time";
import { availabilities, availabilityExceptions, tutorChapters } from "../../../shared/db/schema";
import {
  availabilitiesSchema,
  availabilityExceptionSchema,
  tutorChaptersSchema,
} from "../../../shared/tutor";
import type { AppEnv } from "../../lib/app-env";
import { validate } from "../../lib/validate";
import { requireTutoring, requireViewer } from "../../lib/viewer";
import { replaceAvailabilities, replaceTutorChapters } from "./tutor-offer";
import { tutoringRecord } from "./tutoring-record";

export const tutorRoutes = new Hono<AppEnv>()
  // Anyone may read their own: a former tutor keeps the hours they gave.
  .get("/summary", async (c) => {
    const { lessons: _lessons, ...summary } = await tutoringRecord(
      c.get("db"),
      requireViewer(c).id,
    );

    return c.json(summary);
  })
  .get("/record", async (c) => c.json(await tutoringRecord(c.get("db"), requireViewer(c).id)))
  .get("/chapters", async (c) => {
    const viewer = requireTutoring(c);

    const rows = await c
      .get("db")
      .select({ chapterId: tutorChapters.chapterId })
      .from(tutorChapters)
      .where(eq(tutorChapters.tutorId, viewer.id));

    return c.json(rows.map((row) => row.chapterId));
  })
  .put("/chapters", validate("json", tutorChaptersSchema), async (c) => {
    const viewer = requireTutoring(c);
    const db = c.get("db");

    await replaceTutorChapters(db, viewer.id, c.req.valid("json").chapterIds);

    return c.body(null, 204);
  })
  .get("/availabilities", async (c) => {
    const viewer = requireTutoring(c);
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
    const viewer = requireTutoring(c);
    const db = c.get("db");

    await replaceAvailabilities(db, viewer.id, c.req.valid("json").slots);

    return c.body(null, 204);
  })
  .post("/exceptions", validate("json", availabilityExceptionSchema), async (c) => {
    const viewer = requireTutoring(c);

    const [exception] = await c
      .get("db")
      .insert(availabilityExceptions)
      .values({ tutorId: viewer.id, ...c.req.valid("json") })
      .returning();

    return c.json(exception, 201);
  })
  .delete("/exceptions/:id", async (c) => {
    const viewer = requireTutoring(c);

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
