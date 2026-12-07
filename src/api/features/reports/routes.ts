import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { alerts, lessonStudents, lessons, reports } from "../../../shared/db/schema";
import { reportSchema } from "../../../shared/reports";
import type { AppEnv } from "../../lib/app-env";
import { inBackground } from "../../lib/in-background";
import { requireFeature } from "../../lib/settings";
import { validate } from "../../lib/validate";
import { requireViewer } from "../../lib/viewer";
import { notify, teamRecipients } from "../notifications/notify";

/** "Signaler un problème": free text, visible to the team only. */
export const reportRoutes = new Hono<AppEnv>().post(
  "/",
  validate("json", reportSchema),
  async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    await requireFeature(db, "reports");

    const { lessonId, body } = c.req.valid("json");

    if (lessonId) {
      const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId));

      const seats = await db
        .select()
        .from(lessonStudents)
        .where(eq(lessonStudents.lessonId, lessonId));

      if (
        !lesson ||
        (lesson.tutorId !== viewer.id && !seats.some((seat) => seat.studentId === viewer.id))
      ) {
        throw new HTTPException(404, { message: "Séance introuvable." });
      }
    }

    const [report] = await db
      .insert(reports)
      .values({ authorId: viewer.id, lessonId, body })
      .returning();

    if (!report) {
      throw new Error("Report not saved");
    }

    await db.insert(alerts).values({
      kind: "report",
      targetType: "report",
      targetId: report.id,
      body: `${viewer.name} a signalé un problème.`,
    });

    inBackground(
      c,
      notify(c.env, db, await teamRecipients(db, false), "team_alert", {
        title: "Nouveau signalement",
        body: body.slice(0, 140),
        link: "/equipe/echanges?onglet=signalements",
      }),
    );

    return c.body(null, 201);
  },
);
