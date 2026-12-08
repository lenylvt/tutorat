import { and, count, desc, eq, gte, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { TUTORING_ROLES } from "../../../shared/db/column-values";
import { parisDate } from "../../../shared/calendar/paris-time";
import {
  chapters,
  files,
  lessons,
  requests,
  subjects,
  tutorChapters,
  userRoles,
  users,
} from "../../../shared/db/schema";
import {
  chapterSchema,
  chapterTutorSchema,
  reorderSchema,
  subjectSchema,
} from "../../../shared/team/catalog";
import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import { requireAdministrator, requireTeam } from "../../lib/require-team";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { validate } from "../../lib/validate";
import { inBackground } from "../../lib/in-background";
import { loadLessonCards } from "../lessons/lesson-cards";
import { publishLive } from "../live/publish-live";
import { addTutorChapter, removeTutorChapter } from "../tutor/tutor-offer";
import { catalogUsageMessage } from "./catalog-usage";

/** Programmes: subjects → levels → chapters, edited like a CMS and reordered by drag and drop. */
export const teamCatalogRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    requireAdministrator(c);

    const db = c.get("db");

    const tutorCounts = await db
      .select({ chapterId: tutorChapters.chapterId, total: count() })
      .from(tutorChapters)
      .groupBy(tutorChapters.chapterId);

    const requestCounts = await db
      .select({ chapterId: requests.chapterId, total: count() })
      .from(requests)
      .groupBy(requests.chapterId);

    return c.json({
      subjects: await db.select().from(subjects).orderBy(subjects.position),
      chapters: (await db.select().from(chapters).orderBy(chapters.position)).map((chapter) => ({
        ...chapter,
        tutorCount: tutorCounts.find((row) => row.chapterId === chapter.id)?.total ?? 0,
        requestCount: requestCounts.find((row) => row.chapterId === chapter.id)?.total ?? 0,
      })),
    });
  })
  .post("/subjects", validate("json", subjectSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");

    const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(subjects);

    const [subject] = await db
      .insert(subjects)
      .values({ ...c.req.valid("json"), position: total })
      .returning();

    await audit(db, viewer.id, {
      action: "subject.create",
      targetType: "subject",
      targetId: subject?.id,
      after: subject,
    });

    return c.json(subject, 201);
  })
  .patch("/subjects/:id", validate("json", subjectSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [before] = await db.select().from(subjects).where(eq(subjects.id, id));

    const [subject] = await db
      .update(subjects)
      .set(c.req.valid("json"))
      .where(eq(subjects.id, id))
      .returning();

    await audit(db, viewer.id, {
      action: "subject.update",
      targetType: "subject",
      targetId: id,
      before,
      after: subject,
    });

    return c.json(subject);
  })
  .put("/subjects/order", validate("json", reorderSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const { ids } = c.req.valid("json");

    for (const [position, id] of ids.entries()) {
      await db.update(subjects).set({ position }).where(eq(subjects.id, id));
    }

    await audit(db, viewer.id, { action: "subject.reorder", targetType: "subject", after: ids });

    return c.body(null, 204);
  })
  .post("/chapters", validate("json", chapterSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const input = c.req.valid("json");

    const [{ total } = { total: 0 }] = await db
      .select({ total: count() })
      .from(chapters)
      .where(and(eq(chapters.subjectId, input.subjectId), eq(chapters.level, input.level)));

    const [chapter] = await db
      .insert(chapters)
      .values({ ...input, position: total })
      .returning();

    await audit(db, viewer.id, {
      action: "chapter.create",
      targetType: "chapter",
      targetId: chapter?.id,
      after: chapter,
    });

    return c.json(chapter, 201);
  })
  .patch("/chapters/:id", validate("json", chapterSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [before] = await db.select().from(chapters).where(eq(chapters.id, id));

    const [chapter] = await db
      .update(chapters)
      .set(c.req.valid("json"))
      .where(eq(chapters.id, id))
      .returning();

    await audit(db, viewer.id, {
      action: "chapter.update",
      targetType: "chapter",
      targetId: id,
      before,
      after: chapter,
    });

    return c.json(chapter);
  })
  .delete("/subjects/:id", async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const refusal = await catalogUsageMessage(db, { subjectId: id });

    if (refusal) {
      throw new HTTPException(409, { message: refusal });
    }

    // Shared files keep existing without a subject; chapters, tutors' picks and groups cascade.
    await db.update(files).set({ subjectId: null }).where(eq(files.subjectId, id));

    const [before] = await db.delete(subjects).where(eq(subjects.id, id)).returning();

    await audit(db, viewer.id, {
      action: "subject.delete",
      targetType: "subject",
      targetId: id,
      before,
    });

    return c.body(null, 204);
  })
  .delete("/chapters/:id", async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const refusal = await catalogUsageMessage(db, { chapterId: id });

    if (refusal) {
      throw new HTTPException(409, { message: refusal });
    }

    const [before] = await db.delete(chapters).where(eq(chapters.id, id)).returning();

    await audit(db, viewer.id, {
      action: "chapter.delete",
      targetType: "chapter",
      targetId: id,
      before,
    });

    return c.body(null, 204);
  })
  .put("/chapters/order", validate("json", reorderSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const { ids } = c.req.valid("json");

    for (const [position, id] of ids.entries()) {
      await db.update(chapters).set({ position }).where(eq(chapters.id, id));
    }

    await audit(db, viewer.id, { action: "chapter.reorder", targetType: "chapter", after: ids });

    return c.body(null, 204);
  })
  .get("/chapters/:id", async (c) => {
    requireTeam(c);

    const db = c.get("db");
    const id = c.req.param("id");

    const [row] = await db
      .select({ chapter: chapters, subjectName: subjects.name })
      .from(chapters)
      .innerJoin(subjects, eq(subjects.id, chapters.subjectId))
      .where(eq(chapters.id, id));

    if (!row) {
      throw new HTTPException(404, { message: "Chapitre introuvable." });
    }

    const lessonRows = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(
        and(
          eq(lessons.chapterId, id),
          gte(lessons.date, parisDate(new Date(Date.now() - 90 * 86_400_000))),
        ),
      )
      .orderBy(desc(lessons.date))
      .limit(60);

    return c.json({
      ...row.chapter,
      subjectName: row.subjectName,
      tutors: await db
        .select({ id: users.id, name: users.name, tutorStatus: users.tutorStatus })
        .from(tutorChapters)
        .innerJoin(users, eq(users.id, tutorChapters.tutorId))
        .where(eq(tutorChapters.chapterId, id)),
      requests: await db
        .select({
          id: requests.id,
          status: requests.status,
          createdAt: requests.createdAt,
          studentId: users.id,
          studentName: users.name,
        })
        .from(requests)
        .innerJoin(users, eq(users.id, requests.studentId))
        .where(eq(requests.chapterId, id))
        .orderBy(desc(requests.createdAt))
        .limit(60),
      lessons: await loadLessonCards(
        db,
        await loadSchoolCalendar(db),
        lessonRows.map((lesson) => lesson.id),
      ),
    });
  })
  .post("/chapters/:id/tutors", validate("json", chapterTutorSchema), async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");
    const id = c.req.param("id");
    const { tutorId } = c.req.valid("json");

    const [tutorRole] = await db
      .select()
      .from(userRoles)
      .where(and(eq(userRoles.userId, tutorId), inArray(userRoles.role, TUTORING_ROLES)));

    if (!tutorRole) {
      throw new HTTPException(409, { message: "Cette personne n’a pas le rôle tuteur." });
    }

    if (!(await addTutorChapter(db, tutorId, id))) {
      throw new HTTPException(404, { message: "Chapitre introuvable." });
    }

    await audit(db, viewer.id, {
      action: "chapter.tutor_add",
      targetType: "chapter",
      targetId: id,
      after: { tutorId },
    });

    inBackground(c, publishLive(c.env, [tutorId], ["tutor", "requests"]));

    return c.body(null, 201);
  })
  .delete("/chapters/:id/tutors/:tutorId", async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");
    const id = c.req.param("id");
    const tutorId = c.req.param("tutorId");

    await removeTutorChapter(db, tutorId, id);

    await audit(db, viewer.id, {
      action: "chapter.tutor_remove",
      targetType: "chapter",
      targetId: id,
      before: { tutorId },
    });

    inBackground(c, publishLive(c.env, [tutorId], ["tutor", "requests"]));

    return c.body(null, 204);
  });
