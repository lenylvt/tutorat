import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import {
  cancellations,
  chapters,
  lessonStudents,
  lessons,
  requestOffers,
  requestSlots,
  requests,
  subjects,
  users,
} from "../../../shared/db/schema";
import {
  acceptRequestsSchema,
  addSlotsSchema,
  cancelSchema,
  createRequestSchema,
  slotSchema,
} from "../../../shared/requests";
import { isTeam } from "../../../shared/roles";
import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import { inBackground } from "../../lib/in-background";
import { availableRooms } from "../../lib/schedule/room-availability";
import { eligibleTutors } from "../../lib/schedule/eligible-tutors";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { getSettings } from "../../lib/settings";
import { validate } from "../../lib/validate";
import { requireActive, requireRole, requireTutoring, requireViewer } from "../../lib/viewer";
import { linkedFiles } from "../files/file-links";
import { createRequest } from "./create";
import { buildInbox } from "./inbox";
import { notify } from "../notifications/notify";
import { notifyMatchingTutors } from "./notify-tutors";
import { publishLive } from "../live/publish-live";
import { publishRequestChange } from "./publish-request-change";
import { findOpenSlots, isRequestableSlot } from "./open-slots";

const chapterQuerySchema = z.object({ chapterId: z.string().min(1) });

const roomQuerySchema = slotSchema.extend({
  periodNumber: z.coerce.number().int(),
  periodCount: z.coerce.number().int().min(1).max(2),
  students: z.coerce.number().int().min(1),
});

export const requestRoutes = new Hono<AppEnv>()
  .get("/slots", validate("query", chapterQuerySchema), async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    const settings = await getSettings(db);

    const slots = await findOpenSlots(db, await loadSchoolCalendar(db), {
      chapterId: c.req.valid("query").chapterId,
      studentId: viewer.id,
      minDelayHours: settings.minRequestDelayHours,
    });

    return c.json(slots);
  })
  .get("/tutors", validate("query", chapterQuerySchema), async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    const tutors = (await eligibleTutors(db, c.req.valid("query").chapterId)).filter(
      (tutor) => tutor.id !== viewer.id,
    );

    const met = await db
      .selectDistinct({ tutorId: lessons.tutorId })
      .from(lessonStudents)
      .innerJoin(lessons, eq(lessons.id, lessonStudents.lessonId))
      .where(eq(lessonStudents.studentId, viewer.id));

    const metIds = new Set(met.map((row) => row.tutorId));

    return c.json(
      tutors
        .map((tutor) => ({ ...tutor, hasMet: metIds.has(tutor.id) }))
        .toSorted(
          (a, b) => Number(b.hasMet) - Number(a.hasMet) || a.name.localeCompare(b.name, "fr"),
        ),
    );
  })
  .post("/", validate("json", createRequestSchema), async (c) => {
    const viewer = requireActive(c);

    requireRole(c, "student");

    const db = c.get("db");

    const { request, onlyTutorId } = await createRequest(
      db,
      await loadSchoolCalendar(db),
      viewer,
      c.req.valid("json"),
    );

    inBackground(c, notifyMatchingTutors(c.env, db, request.id, onlyTutorId));

    return c.json(request, 201);
  })
  .get("/mine", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    const rows = await db
      .select({
        request: requests,
        chapterTitle: chapters.title,
        subjectName: subjects.name,
        tutorName: users.name,
      })
      .from(requests)
      .innerJoin(chapters, eq(chapters.id, requests.chapterId))
      .innerJoin(subjects, eq(subjects.id, chapters.subjectId))
      .leftJoin(users, eq(users.id, requests.targetTutorId))
      .where(eq(requests.studentId, viewer.id))
      .orderBy(desc(requests.createdAt))
      .limit(50);

    const slots = rows.length
      ? await db
          .select()
          .from(requestSlots)
          .where(
            inArray(
              requestSlots.requestId,
              rows.map((row) => row.request.id),
            ),
          )
          .orderBy(asc(requestSlots.date), asc(requestSlots.periodNumber))
      : [];

    const attached = await linkedFiles(
      db,
      "request",
      rows.map((row) => row.request.id),
    );

    return c.json(
      rows.map((row) => ({
        ...row.request,
        chapterTitle: row.chapterTitle,
        subjectName: row.subjectName,
        targetTutorName: row.tutorName,
        slots: slots.filter((slot) => slot.requestId === row.request.id),
        files: attached.filter((file) => file.targetId === row.request.id),
      })),
    );
  })
  .post("/:id/cancel", validate("json", cancelSchema), async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");
    const id = c.req.param("id");

    // The team cancels anyone's request; a student only their own.
    const isTeamViewer = isTeam(viewer.roles);

    const [updated] = await db
      .update(requests)
      .set({ status: "cancelled" })
      .where(
        and(
          eq(requests.id, id),
          isTeamViewer ? undefined : eq(requests.studentId, viewer.id),
          eq(requests.status, "open"),
        ),
      )
      .returning({
        id: requests.id,
        chapterId: requests.chapterId,
        studentId: requests.studentId,
      });

    if (!updated) {
      throw new HTTPException(409, { message: "Cette demande n’est plus en attente." });
    }

    inBackground(
      c,
      publishRequestChange(c.env, db, {
        chapterId: updated.chapterId,
        studentIds: [updated.studentId],
      }),
    );

    const { note } = c.req.valid("json");

    await db
      .insert(cancellations)
      .values({ requestId: id, userId: viewer.id, note: note === "" ? null : note });

    if (updated.studentId !== viewer.id) {
      await audit(db, viewer.id, {
        action: "request.cancel",
        targetType: "request",
        targetId: id,
        after: { note },
      });

      inBackground(
        c,
        notify(c.env, db, [updated.studentId], "team_broadcast", {
          title: "Votre demande a été annulée par l’équipe",
          body: note === "" ? "Vous pouvez redemander de l’aide quand vous voulez." : note,
          link: `/demandes/${id}`,
        }),
      );

      inBackground(c, publishLive(c.env, [viewer.id], ["team"]));
    }

    return c.body(null, 204);
  })
  .post("/:id/slots", validate("json", addSlotsSchema), async (c) => {
    const viewer = requireActive(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [request] = await db
      .select()
      .from(requests)
      .where(
        and(
          eq(requests.id, id),
          eq(requests.studentId, viewer.id),
          eq(requests.status, "open"),
          eq(requests.kind, "lesson"),
        ),
      );

    if (!request) {
      throw new HTTPException(404, { message: "Demande introuvable." });
    }

    const calendar = await loadSchoolCalendar(db);

    const settings = await getSettings(db);

    const existing = await db.select().from(requestSlots).where(eq(requestSlots.requestId, id));

    const added = c.req
      .valid("json")
      .slots.filter(
        (slot) =>
          isRequestableSlot(calendar, slot, settings.minRequestDelayHours) &&
          !existing.some((row) => row.date === slot.date && row.periodNumber === slot.periodNumber),
      );

    if (added.length > 0) {
      await db.insert(requestSlots).values(added.map((slot) => ({ requestId: id, ...slot })));

      await db
        .update(requests)
        .set({ alertedAt: null, createdAt: new Date() })
        .where(eq(requests.id, id));

      inBackground(c, notifyMatchingTutors(c.env, db, id));
    }

    return c.json({ added: added.length });
  })
  .get("/inbox", async (c) => {
    const viewer = requireTutoring(c);
    const db = c.get("db");

    return c.json(await buildInbox(db, await loadSchoolCalendar(db), viewer));
  })
  .get("/rooms", validate("query", roomQuerySchema), async (c) => {
    const viewer = requireTutoring(c);
    const db = c.get("db");
    const query = c.req.valid("query");

    const candidates = await availableRooms(db, await loadSchoolCalendar(db), {
      slot: { date: query.date, periodNumber: query.periodNumber },
      periodCount: query.periodCount,
      tutorId: viewer.id,
    });

    return c.json(candidates.filter((room) => room.isDefault || room.seatsLeft >= query.students));
  })
  .post("/accept", validate("json", acceptRequestsSchema), async (c) => {
    const viewer = requireActive(c);

    requireTutoring(c);

    // Through the school's single booking desk, so concurrent acceptances never double-book.
    const desk = c.env.BOOKING.get(c.env.BOOKING.idFromName("school"));

    const outcome = await desk.accept(viewer, c.req.valid("json"));

    if (!outcome.isDone) {
      throw new HTTPException(outcome.status, { message: outcome.message });
    }

    return c.json({ lessonId: outcome.lessonId }, 201);
  })
  .post("/:id/answer", async (c) => {
    const viewer = requireActive(c);

    requireTutoring(c);

    const desk = c.env.BOOKING.get(c.env.BOOKING.idFromName("school"));

    const outcome = await desk.answerQuestion(viewer, c.req.param("id"));

    if (!outcome.isDone) {
      throw new HTTPException(outcome.status, { message: outcome.message });
    }

    return c.json({ conversationId: outcome.conversationId }, 201);
  })
  .post("/:id/decline", async (c) => {
    const viewer = requireTutoring(c);

    await c
      .get("db")
      .insert(requestOffers)
      .values({ requestId: c.req.param("id"), tutorId: viewer.id, status: "declined" })
      .onConflictDoNothing();

    inBackground(c, publishLive(c.env, [viewer.id], ["requests"]));

    return c.body(null, 204);
  })
  // Undoes "Pas pour moi": the request comes back to this tutor's inbox.
  .delete("/:id/decline", async (c) => {
    const viewer = requireTutoring(c);

    await c
      .get("db")
      .delete(requestOffers)
      .where(
        and(eq(requestOffers.requestId, c.req.param("id")), eq(requestOffers.tutorId, viewer.id)),
      );

    inBackground(c, publishLive(c.env, [viewer.id], ["requests"]));

    return c.body(null, 204);
  });
