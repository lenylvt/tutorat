import { and, eq } from "drizzle-orm";

import { chapters, requestOffers, requestSlots, requests } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { eligibleTutors } from "../../lib/schedule/eligible-tutors";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { loadTutorAvailability } from "../../lib/schedule/tutor-availability";
import { notify } from "../notifications/notify";

/**
 * Tells the tutors a request is for: they have its chapter and are free on one of its slots.
 * `onlyTutorId` limits it to the tutor asked by name, during the exclusivity.
 */
export async function notifyMatchingTutors(
  env: Env,
  db: Db,
  requestId: string,
  onlyTutorId?: string,
) {
  const [request] = await db
    .select({ request: requests, chapterTitle: chapters.title })
    .from(requests)
    .innerJoin(chapters, eq(chapters.id, requests.chapterId))
    .where(and(eq(requests.id, requestId), eq(requests.status, "open")));

  if (!request) {
    return;
  }

  const slots = await db.select().from(requestSlots).where(eq(requestSlots.requestId, requestId));

  const declined = await db
    .select()
    .from(requestOffers)
    .where(eq(requestOffers.requestId, requestId));

  const calendar = await loadSchoolCalendar(db);

  const dates = slots.map((slot) => slot.date).toSorted();

  const availability = await loadTutorAvailability(
    db,
    calendar,
    dates[0] ?? "",
    dates.at(-1) ?? "",
  );

  const tutors = (await eligibleTutors(db, request.request.chapterId)).filter(
    (tutor) =>
      tutor.id !== request.request.studentId &&
      (onlyTutorId === undefined || tutor.id === onlyTutorId) &&
      !declined.some((offer) => offer.tutorId === tutor.id) &&
      // A question needs no free period: any tutor of the chapter can answer in the chat.
      (request.request.kind === "chat" ||
        slots.some((slot) => availability.isFree(tutor.id, slot))),
  );

  await notify(
    env,
    db,
    tutors.map((tutor) => tutor.id),
    "request_new",
    request.request.kind === "chat"
      ? {
          title: onlyTutorId ? "Un élève vous pose une question" : "Nouvelle question",
          body: `${request.chapterTitle} · ${request.request.message?.slice(0, 120) ?? ""}`,
          link: "/demandes-recues",
        }
      : {
          title: onlyTutorId ? "Un élève vous demande" : "Nouvelle demande",
          body: `${request.chapterTitle} · ${slots.length > 1 ? `${slots.length} créneaux possibles` : "1 créneau"}`,
          link: "/demandes-recues",
        },
  );
}
