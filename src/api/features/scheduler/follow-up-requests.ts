import { and, eq, isNull, lte } from "drizzle-orm";

import { alerts, chapters, requests, users } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { getSettings } from "../../lib/settings";
import { notify, teamRecipients } from "../notifications/notify";
import { notifyMatchingTutors } from "../requests/notify-tutors";
import { unansweredDigest } from "./unanswered-digest";

/**
 * Two follow-ups on open requests: once a tutor's exclusivity ends, every matching tutor hears of it;
 * after the alert delay without an answer, référents are alerted and the student is invited to add slots.
 */
export async function followUpRequests(env: Env, db: Db) {
  const now = new Date();

  const settings = await getSettings(db);

  const exclusivityOver = await db
    .select({ id: requests.id })
    .from(requests)
    .where(
      and(
        eq(requests.status, "open"),
        isNull(requests.broadcastAt),
        lte(requests.exclusiveUntil, now),
      ),
    );

  for (const request of exclusivityOver) {
    await db.update(requests).set({ broadcastAt: now }).where(eq(requests.id, request.id));

    await notifyMatchingTutors(env, db, request.id);
  }

  const unanswered = await db
    .select({
      id: requests.id,
      studentId: requests.studentId,
      studentName: users.name,
      chapterTitle: chapters.title,
      kind: requests.kind,
    })
    .from(requests)
    .innerJoin(users, eq(users.id, requests.studentId))
    .innerJoin(chapters, eq(chapters.id, requests.chapterId))
    .where(
      and(
        eq(requests.status, "open"),
        isNull(requests.alertedAt),
        lte(
          requests.createdAt,
          new Date(now.getTime() - settings.unansweredAlertHours * 3_600_000),
        ),
      ),
    );

  if (unanswered.length === 0) {
    return;
  }

  const team = await teamRecipients(db, false);

  for (const request of unanswered) {
    const body = `${request.studentName} attend un tuteur en ${request.chapterTitle}.`;

    await db.update(requests).set({ alertedAt: now }).where(eq(requests.id, request.id));

    await db
      .insert(alerts)
      .values({ kind: "request_unanswered", targetType: "request", targetId: request.id, body });

    await notify(env, db, [request.studentId], "request_waiting", {
      title: request.kind === "chat" ? "Pas encore de réponse" : "Pas encore de tuteur",
      body:
        request.kind === "chat"
          ? `Votre question en ${request.chapterTitle} attend toujours. Vous pouvez aussi demander une séance.`
          : `Ajoutez des créneaux à votre demande en ${request.chapterTitle} pour trouver quelqu’un plus vite.`,
      link: `/demandes/${request.id}`,
    });
  }

  await notify(env, db, team, "team_alert", {
    ...unansweredDigest(unanswered),
    link: "/equipe/activite?onglet=demandes&statut=open",
  });
}
