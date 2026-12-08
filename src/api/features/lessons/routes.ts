import { and, asc, desc, eq, gte, lte, ne, or } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { parisDate } from "../../../shared/calendar/paris-time";
import { formatDay } from "../../../shared/calendar/format-day";
import { formatPeriod } from "../../../shared/calendar/format-period";
import { dayOfWeek } from "../../../shared/calendar/iso-date";
import {
  cancellations,
  conversations,
  lessonContents,
  lessonStudents,
  lessons,
  reports,
  rooms,
  users,
} from "../../../shared/db/schema";
import {
  lessonContentSchema,
  lessonPlacementSchema,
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
        card.groupId ? eq(conversations.groupId, card.groupId) : eq(conversations.lessonId, id),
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
  })
  .patch("/:id/placement", validate("json", lessonPlacementSchema), async (c) => {
    const viewer = requireViewer(c);

    if (!isTeam(viewer.roles)) {
      throw new HTTPException(403, { message: "Réservé à l’équipe." });
    }

    const db = c.get("db");
    const id = c.req.param("id");
    const placement = c.req.valid("json");

    const [lesson] = await db.select().from(lessons).where(eq(lessons.id, id));

    const [room] = await db.select().from(rooms).where(eq(rooms.id, placement.roomId));

    if (!lesson || !room || lesson.status !== "scheduled") {
      throw new HTTPException(404, { message: "Séance ou salle introuvable." });
    }

    const calendar = await loadSchoolCalendar(db);

    if (placement.periodNumber !== lesson.periodNumber) {
      const sameDay = await db
        .select({ periodNumber: lessons.periodNumber, periodCount: lessons.periodCount })
        .from(lessons)
        .where(
          and(
            eq(lessons.tutorId, lesson.tutorId),
            eq(lessons.date, lesson.date),
            eq(lessons.status, "scheduled"),
            ne(lessons.id, id),
          ),
        );

      const isClashing = sameDay.some(
        (other) =>
          other.periodNumber < placement.periodNumber + lesson.periodCount &&
          placement.periodNumber < other.periodNumber + other.periodCount,
      );

      const times = calendar.timesOf(
        { date: lesson.date, periodNumber: placement.periodNumber },
        lesson.periodCount,
      );

      if (isClashing || !times) {
        throw new HTTPException(409, { message: "Le tuteur a déjà une séance à ce créneau." });
      }
    }

    await db
      .update(lessons)
      .set({ roomId: room.id, periodNumber: placement.periodNumber, isRoomPending: false })
      .where(eq(lessons.id, id));

    await audit(db, viewer.id, {
      action: "lesson.move",
      targetType: "lesson",
      targetId: id,
      before: { roomId: lesson.roomId, periodNumber: lesson.periodNumber },
      after: placement,
    });

    const students = await db
      .select({ id: lessonStudents.studentId })
      .from(lessonStudents)
      .where(and(eq(lessonStudents.lessonId, id), eq(lessonStudents.isCancelled, false)));

    inBackground(
      c,
      notify(
        c.env,
        db,
        [lesson.tutorId, ...students.map((student) => student.id)],
        "lesson_changed",
        {
          title: "Séance déplacée",
          body: `${formatDay(lesson.date)}, ${formatPeriod(calendar.periods, placement.periodNumber, dayOfWeek(lesson.date))} : ${room.name}.`,
          link: `/seances/${id}`,
        },
      ),
    );

    return c.body(null, 204);
  });
