import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { cancelSchema } from "../../../../shared/requests";
import {
  bookingCheckSchema,
  lessonEditSchema,
  lessonStudentSchema,
  teamLessonSchema,
} from "../../../../shared/team/lesson-edits";
import type { AppEnv } from "../../../lib/app-env";
import { audit } from "../../../lib/audit";
import { inBackground } from "../../../lib/in-background";
import { inEu } from "../../../lib/in-eu";
import { requireTeam } from "../../../lib/require-team";
import { loadSchoolCalendar } from "../../../lib/schedule/school-calendar";
import { validate } from "../../../lib/validate";
import { loadViewer } from "../../../lib/viewer";
import { publishLive } from "../../live/publish-live";
import { notify } from "../../notifications/notify";
import { bookingWarnings } from "./booking-warnings";
import { editLesson } from "./edit-lesson";
import { planLesson } from "./plan-lesson";
import { restoreLesson } from "./restore-lesson";
import { seatStudent } from "./seat-student";

/** What only the team does to lessons: plan one by hand, change it, seat or remove a student. */
export const teamLessonRoutes = new Hono<AppEnv>()
  .post("/warnings", validate("json", bookingCheckSchema), async (c) => {
    requireTeam(c);

    const db = c.get("db");

    return c.json({
      warnings: await bookingWarnings(db, await loadSchoolCalendar(db), c.req.valid("json")),
    });
  })
  .post("/", validate("json", teamLessonSchema), async (c) => {
    const actor = requireTeam(c);
    const db = c.get("db");

    const result = await planLesson(
      c.env,
      db,
      await loadSchoolCalendar(db),
      actor,
      c.req.valid("json"),
    );

    inBackground(c, result.afterResponse());

    inBackground(c, publishLive(c.env, [actor.id], ["team", "lessons"]));

    return c.json({ lessonId: result.lessonId }, 201);
  })
  .patch("/:id", validate("json", lessonEditSchema), async (c) => {
    const actor = requireTeam(c);
    const db = c.get("db");

    const afterResponse = await editLesson(
      c.env,
      db,
      await loadSchoolCalendar(db),
      actor,
      c.req.param("id"),
      c.req.valid("json"),
    );

    inBackground(c, afterResponse());

    inBackground(c, publishLive(c.env, [actor.id], ["team", "lessons"]));

    return c.body(null, 204);
  })
  .post("/:id/students", validate("json", lessonStudentSchema), async (c) => {
    const actor = requireTeam(c);
    const db = c.get("db");

    const afterResponse = await seatStudent(
      c.env,
      db,
      await loadSchoolCalendar(db),
      actor,
      c.req.param("id"),
      c.req.valid("json").studentId,
    );

    inBackground(c, afterResponse());

    inBackground(c, publishLive(c.env, [actor.id], ["team", "lessons"]));

    return c.body(null, 204);
  })
  // Takes a student out, exactly as if they had cancelled their seat themself.
  .post("/:id/students/:studentId/cancel", validate("json", cancelSchema), async (c) => {
    const actor = requireTeam(c);
    const db = c.get("db");
    const lessonId = c.req.param("id");

    const student = await loadViewer(db, c.req.param("studentId"));

    if (!student) {
      throw new HTTPException(404, { message: "Élève introuvable." });
    }

    const desk = inEu(c.env.BOOKING).getByName("school");

    const outcome = await desk.cancelLesson(student, lessonId, c.req.valid("json").note);

    if (!outcome.isDone) {
      throw new HTTPException(outcome.status, { message: outcome.message });
    }

    await audit(db, actor.id, {
      action: "lesson.remove_student",
      targetType: "lesson",
      targetId: lessonId,
      after: { studentId: student.id, note: c.req.valid("json").note },
    });

    const { note } = c.req.valid("json");

    // The tutor heard from the cancellation; the student, who did nothing, hears it here.
    inBackground(
      c,
      notify(c.env, db, [student.id], "lesson_changed", {
        title: "L’équipe vous a retiré d’une séance",
        body: note === "" ? "Écrivez à l’équipe si c’est une erreur." : note,
        link: `/seances/${lessonId}`,
      }),
    );

    inBackground(c, publishLive(c.env, [actor.id], ["team"]));

    return c.body(null, 204);
  })
  .post("/:id/restore", async (c) => {
    const actor = requireTeam(c);
    const db = c.get("db");

    const afterResponse = await restoreLesson(
      c.env,
      db,
      await loadSchoolCalendar(db),
      actor,
      c.req.param("id"),
    );

    inBackground(c, afterResponse());

    inBackground(c, publishLive(c.env, [actor.id], ["team", "lessons", "requests"]));

    return c.body(null, 204);
  });
