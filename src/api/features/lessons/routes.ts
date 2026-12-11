import { and, asc, desc, eq, gte, isNull, lte, or } from "drizzle-orm";
import { Hono } from "hono";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";

import { parisDate } from "../../../shared/calendar/paris-time";
import {
  cancellations,
  conversations,
  lessonContents,
  lessonStudents,
  lessons,
  reports,
  users,
} from "../../../shared/db/schema";
import {
  lessonContentEditSchema,
  lessonContentSchema,
  lessonScopeSchema,
} from "../../../shared/lessons";
import { cancelSchema } from "../../../shared/requests";
import { isTeam } from "../../../shared/roles";
import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import { inBackground } from "../../lib/in-background";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { validate } from "../../lib/validate";
import { requireActive, requireViewer } from "../../lib/viewer";
import { linkFiles, linkedFiles } from "../files/file-links";
import { publishLive } from "../live/publish-live";
import { notify } from "../notifications/notify";
import { cancelTodaysLessons } from "./cancel-today";
import { lessonAsks } from "./lesson-asks";
import { loadLessonCards } from "./lesson-cards";
import { inList } from "../../lib/in-list";
import { inEu } from "../../lib/in-eu";
import { loadAudiences } from "../open-hours/load-audiences";

/** A lesson note its author or the team may correct or remove; anyone else gets a 404. */
async function requireContentEditor(c: Context<AppEnv>) {
  const viewer = requireViewer(c);

  const [content] = await c
    .get("db")
    .select()
    .from(lessonContents)
    .where(
      and(
        eq(lessonContents.id, c.req.param("contentId") ?? ""),
        eq(lessonContents.lessonId, c.req.param("id") ?? ""),
      ),
    );

  if (!content || (content.authorId !== viewer.id && !isTeam(viewer.roles))) {
    throw new HTTPException(404, { message: "Note introuvable." });
  }

  return content;
}

export const lessonRoutes = new Hono<AppEnv>()
  .get("/mine", validate("query", lessonScopeSchema), async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");
    const now = new Date();
    const today = parisDate(now);
    const isUpcoming = c.req.valid("query").scope === "upcoming";

    const asStudent = await db
      .select({ id: lessonStudents.lessonId })
      .from(lessonStudents)
      .where(and(eq(lessonStudents.studentId, viewer.id), eq(lessonStudents.isCancelled, false)));

    const rows = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(
        and(
          or(
            eq(lessons.tutorId, viewer.id),
            inList(
              lessons.id,
              asStudent.map((row) => row.id),
            ),
          ),
          isUpcoming
            ? and(gte(lessons.date, today), eq(lessons.status, "scheduled"))
            : lte(lessons.date, today),
        ),
      )
      .orderBy(isUpcoming ? asc(lessons.date) : desc(lessons.date))
      .limit(isUpcoming ? 60 : 100);

    const cards = await loadLessonCards(
      db,
      await loadSchoolCalendar(db),
      rows.map((row) => row.id),
    );

    // Today's lessons move to the past once they end, not at midnight: that is when a student
    // looks for the notes or wants to report a problem.
    const past = cards.filter((card) =>
      card.endsAt === null ? card.date < today : card.endsAt <= now,
    );

    return c.json(isUpcoming ? cards.filter((card) => !past.includes(card)) : past.toReversed());
  })
  .get("/:id", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [card] = await loadLessonCards(db, await loadSchoolCalendar(db), [id]);

    if (!card) {
      throw new HTTPException(404, { message: "Séance introuvable." });
    }

    const isTutor = card.tutor.id === viewer.id;
    const isStudent = card.students.some((student) => student.id === viewer.id);
    const isTeamViewer = isTeam(viewer.roles);

    if (!isTutor && !isStudent && !isTeamViewer) {
      throw new HTTPException(404, { message: "Séance introuvable." });
    }

    const contents = await db
      .select({
        id: lessonContents.id,
        authorId: lessonContents.authorId,
        body: lessonContents.body,
        createdAt: lessonContents.createdAt,
        authorName: users.name,
      })
      .from(lessonContents)
      .innerJoin(users, eq(users.id, lessonContents.authorId))
      .where(eq(lessonContents.lessonId, id))
      .orderBy(asc(lessonContents.createdAt));

    const [conversation] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(
        and(
          card.groupId ? eq(conversations.groupId, card.groupId) : eq(conversations.lessonId, id),
          isNull(conversations.deletedAt),
        ),
      );

    const teamView = isTeamViewer
      ? {
          cancellations: await db
            .select({
              id: cancellations.id,
              note: cancellations.note,
              createdAt: cancellations.createdAt,
              userId: users.id,
              userName: users.name,
            })
            .from(cancellations)
            .innerJoin(users, eq(users.id, cancellations.userId))
            .where(eq(cancellations.lessonId, id))
            .orderBy(desc(cancellations.createdAt)),
          reports: await db
            .select({
              id: reports.id,
              body: reports.body,
              status: reports.status,
              createdAt: reports.createdAt,
              authorId: users.id,
              authorName: users.name,
            })
            .from(reports)
            .innerJoin(users, eq(users.id, reports.authorId))
            .where(eq(reports.lessonId, id))
            .orderBy(desc(reports.createdAt)),
          // What the team edits on an Open Hour, as the teacher set it.
          openHourAudience: card.openHour
            ? ((await loadAudiences(db, [id])).get(id)?.set ?? null)
            : null,
        }
      : null;

    return c.json({
      ...card,
      myRole: isTutor ? "tutor" : isStudent ? "student" : "team",
      contents,
      files: await linkedFiles(db, "lesson", [id]),
      asks: isTutor || isTeamViewer ? await lessonAsks(db, id) : [],
      conversationId: conversation?.id ?? null,
      team: teamView,
    });
  })
  // "Je ne peux pas assurer aujourd’hui": the tutor's remaining lessons of the day at once.
  .post("/cancel-today", validate("json", cancelSchema), async (c) => {
    const viewer = requireViewer(c);
    const note = c.req.valid("json").note;

    const count = await cancelTodaysLessons(c.env, c.get("db"), viewer, note);

    inBackground(c, publishLive(c.env, [viewer.id], ["lessons", "requests"]));

    return c.json({ count });
  })
  .post("/:id/cancel", validate("json", cancelSchema), async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    // Through the booking desk, so a tutor cannot add a student to a lesson being cancelled.
    const desk = inEu(c.env.BOOKING).getByName("school");

    const outcome = await desk.cancelLesson(viewer, c.req.param("id"), c.req.valid("json").note);

    if (!outcome.isDone) {
      throw new HTTPException(outcome.status, { message: outcome.message });
    }

    if (isTeam(viewer.roles)) {
      await audit(db, viewer.id, {
        action: "lesson.cancel",
        targetType: "lesson",
        targetId: c.req.param("id"),
      });
    }

    // The canceller's other devices too: notify only reaches the people affected.
    inBackground(c, publishLive(c.env, [viewer.id], ["lessons", "requests"]));

    return c.body(null, 204);
  })
  // "Finalement je viens": a student takes back the seat they cancelled.
  .post("/:id/rejoin", async (c) => {
    const viewer = requireActive(c);
    const desk = inEu(c.env.BOOKING).getByName("school");

    const outcome = await desk.rejoinLesson(viewer, c.req.param("id"));

    if (!outcome.isDone) {
      throw new HTTPException(outcome.status, { message: outcome.message });
    }

    inBackground(c, publishLive(c.env, [viewer.id], ["lessons", "requests", "conversations"]));

    return c.body(null, 204);
  })
  .patch("/:id/contents/:contentId", validate("json", lessonContentEditSchema), async (c) => {
    const content = await requireContentEditor(c);

    await c
      .get("db")
      .update(lessonContents)
      .set({ body: c.req.valid("json").body })
      .where(eq(lessonContents.id, content.id));

    return c.body(null, 204);
  })
  .delete("/:id/contents/:contentId", async (c) => {
    const content = await requireContentEditor(c);

    await c.get("db").delete(lessonContents).where(eq(lessonContents.id, content.id));

    return c.body(null, 204);
  })
  .post("/:id/contents", validate("json", lessonContentSchema), async (c) => {
    const viewer = requireActive(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [lesson] = await db.select().from(lessons).where(eq(lessons.id, id));

    if (lesson?.tutorId !== viewer.id) {
      throw new HTTPException(403, { message: "Seul le tuteur publie le contenu de séance." });
    }

    const { body, fileIds } = c.req.valid("json");

    if (body !== "") {
      await db.insert(lessonContents).values({ lessonId: id, authorId: viewer.id, body });
    }

    await linkFiles(db, viewer.id, fileIds, "lesson", id);

    const students = await db
      .select({ id: lessonStudents.studentId })
      .from(lessonStudents)
      .where(and(eq(lessonStudents.lessonId, id), eq(lessonStudents.isCancelled, false)));

    if (body !== "" || fileIds.length > 0) {
      inBackground(
        c,
        notify(
          c.env,
          db,
          students.map((student) => student.id),
          "lesson_content",
          {
            title: `${viewer.name} a publié le contenu de séance`,
            body:
              body === ""
                ? `${fileIds.length} fichier${fileIds.length > 1 ? "s" : ""} ajouté${fileIds.length > 1 ? "s" : ""}`
                : body.slice(0, 140),
            link: `/seances/${id}`,
          },
        ),
      );
    }

    return c.body(null, 201);
  });
