import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { lessons, requests } from "../../../../shared/db/schema";
import { requestAssignSchema, requestEditSchema } from "../../../../shared/team/request-edits";
import type { AppEnv } from "../../../lib/app-env";
import { audit } from "../../../lib/audit";
import { inBackground } from "../../../lib/in-background";
import { inEu } from "../../../lib/in-eu";
import { requireTeam } from "../../../lib/require-team";
import { loadSchoolCalendar } from "../../../lib/schedule/school-calendar";
import { validate } from "../../../lib/validate";
import { publishLive } from "../../live/publish-live";
import { notify } from "../../notifications/notify";
import { notifyMatchingTutors } from "../../requests/notify-tutors";
import { publishRequestChange } from "../../requests/publish-request-change";
import { broadcastRequest, editRequest, reopenRequest } from "./edit-request";
import { loadLessonTutor } from "./lesson-people";

/** What only the team does to requests: change them, send them to all, hand them over, reopen. */
export const teamRequestRoutes = new Hono<AppEnv>()
  .patch("/:id", validate("json", requestEditSchema), async (c) => {
    const actor = requireTeam(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const edited = await editRequest(
      db,
      await loadSchoolCalendar(db),
      actor,
      id,
      c.req.valid("json"),
    );

    inBackground(c, notifyMatchingTutors(c.env, db, id, edited.onlyTutorId));

    inBackground(
      c,
      notify(c.env, db, [edited.studentId], "team_broadcast", {
        title: "L’équipe a modifié votre demande",
        body: `Par ${actor.name}. Écrivez à l’équipe si quelque chose ne va pas.`,
        link: `/demandes/${id}`,
      }),
    );

    inBackground(
      c,
      publishRequestChange(c.env, db, {
        chapterId: edited.chapterId,
        studentIds: [edited.studentId],
      }),
    );

    return c.body(null, 204);
  })
  .post("/:id/broadcast", async (c) => {
    const actor = requireTeam(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const request = await broadcastRequest(db, actor, id);

    inBackground(c, notifyMatchingTutors(c.env, db, id));

    inBackground(
      c,
      publishRequestChange(c.env, db, {
        chapterId: request.chapterId,
        studentIds: [request.studentId],
      }),
    );

    return c.body(null, 204);
  })
  .post("/:id/reopen", async (c) => {
    const actor = requireTeam(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const request = await reopenRequest(db, await loadSchoolCalendar(db), actor, id);

    inBackground(c, notifyMatchingTutors(c.env, db, id));

    inBackground(
      c,
      notify(c.env, db, [request.studentId], "team_broadcast", {
        title: "L’équipe a rouvert votre demande",
        body: "Elle est de nouveau proposée aux tuteurs.",
        link: `/demandes/${id}`,
      }),
    );

    inBackground(
      c,
      publishRequestChange(c.env, db, {
        chapterId: request.chapterId,
        studentIds: [request.studentId],
      }),
    );

    return c.body(null, 204);
  })
  // As if the tutor had accepted it (a question: answered it), whatever their dispos or exclusivity.
  .post("/:id/assign", validate("json", requestAssignSchema), async (c) => {
    const actor = requireTeam(c);
    const db = c.get("db");
    const id = c.req.param("id");
    const input = c.req.valid("json");

    const [request] = await db.select().from(requests).where(eq(requests.id, id));

    if (!request) {
      throw new HTTPException(404, { message: "Demande introuvable." });
    }

    const tutor = await loadLessonTutor(db, input.tutorId);

    const desk = inEu(c.env.BOOKING).getByName("school");

    if (request.kind === "chat") {
      const outcome = await desk.answerQuestion(tutor, id, true);

      if (!outcome.isDone) {
        throw new HTTPException(outcome.status, { message: outcome.message });
      }

      await audit(db, actor.id, {
        action: "request.assign",
        targetType: "request",
        targetId: id,
        after: { tutorId: tutor.id },
      });

      inBackground(
        c,
        notify(c.env, db, [tutor.id], "request_accepted", {
          title: "L’équipe vous a confié une question",
          body: request.message ?? "Répondez à l’élève dans la conversation.",
          link: `/messages/${outcome.conversationId}`,
        }),
      );

      return c.json({ lessonId: null, conversationId: outcome.conversationId }, 201);
    }

    if (input.slot === null) {
      throw new HTTPException(400, { message: "Choisissez un créneau." });
    }

    // The tutor's lesson on this chapter at that time takes the student rather than a second one.
    const [joinable] = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(
        and(
          eq(lessons.tutorId, tutor.id),
          eq(lessons.chapterId, request.chapterId),
          eq(lessons.date, input.slot.date),
          eq(lessons.periodNumber, input.slot.periodNumber),
          eq(lessons.status, "scheduled"),
        ),
      );

    const outcome = await desk.accept(
      tutor,
      {
        requestIds: [id],
        slot: input.slot,
        periodCount: input.periodCount,
        roomId: joinable ? null : input.roomId,
        lessonId: joinable?.id ?? null,
      },
      true,
    );

    if (!outcome.isDone) {
      throw new HTTPException(outcome.status, { message: outcome.message });
    }

    await audit(db, actor.id, {
      action: "request.assign",
      targetType: "request",
      targetId: id,
      after: { tutorId: tutor.id, slot: input.slot, lessonId: outcome.lessonId },
    });

    // The students hear from the acceptance; the tutor, who did nothing, hears it here.
    inBackground(
      c,
      notify(c.env, db, [tutor.id], "request_accepted", {
        title: "L’équipe vous a confié une séance",
        body: "Retrouvez-la dans vos séances.",
        link: `/seances/${outcome.lessonId}`,
      }),
    );

    inBackground(c, publishLive(c.env, [actor.id], ["team"]));

    return c.json({ lessonId: outcome.lessonId, conversationId: null }, 201);
  });
