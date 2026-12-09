import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";

import { chapters, requestOffers, requestSlots, requests } from "../../../../shared/db/schema";
import type { requestEditSchema } from "../../../../shared/team/request-edits";
import { audit } from "../../../lib/audit";
import type { Db } from "../../../lib/db";
import type { SchoolCalendarData } from "../../../lib/schedule/school-calendar";
import { getSettings } from "../../../lib/settings";
import type { Viewer } from "../../../lib/viewer";
import { isRequestableSlot } from "../../requests/open-slots";

type RequestEdit = z.infer<typeof requestEditSchema>;

async function loadRequest(db: Db, requestId: string) {
  const [request] = await db.select().from(requests).where(eq(requests.id, requestId));

  if (!request) {
    throw new HTTPException(404, { message: "Demande introuvable." });
  }

  return request;
}

/**
 * Changes an open request as its student could not: another chapter, message or tutor asked by
 * name, other slots. Naming a tutor gives them the usual exclusivity; removing them sends it to all.
 */
export async function editRequest(
  db: Db,
  calendar: SchoolCalendarData,
  actor: Viewer,
  requestId: string,
  edit: RequestEdit,
) {
  const request = await loadRequest(db, requestId);

  if (request.status !== "open") {
    throw new HTTPException(409, { message: "Seule une demande en attente se modifie." });
  }

  if (edit.chapterId !== undefined) {
    const [chapter] = await db.select().from(chapters).where(eq(chapters.id, edit.chapterId));

    if (!chapter?.active) {
      throw new HTTPException(400, { message: "Ce chapitre n’existe plus." });
    }
  }

  if (edit.slots !== undefined) {
    if (request.kind !== "lesson") {
      throw new HTTPException(400, { message: "Une question n’a pas de créneau." });
    }

    if (!edit.slots.every((slot) => isRequestableSlot(calendar, slot, 0))) {
      throw new HTTPException(400, {
        message: "Choisissez des créneaux à venir, en période scolaire.",
      });
    }
  }

  const now = new Date();

  const settings = await getSettings(db);

  const target =
    edit.targetTutorId === undefined
      ? {}
      : edit.targetTutorId === null
        ? { targetTutorId: null, exclusiveUntil: null, broadcastAt: request.broadcastAt ?? now }
        : {
            targetTutorId: edit.targetTutorId,
            exclusiveUntil: new Date(now.getTime() + settings.exclusivityHours * 3_600_000),
            broadcastAt: null,
          };

  await db
    .update(requests)
    .set({
      ...target,
      chapterId: edit.chapterId ?? request.chapterId,
      message: edit.message === undefined ? request.message : edit.message || null,
      // Changed by hand: the "no answer" alert counts again from now.
      alertedAt: null,
    })
    .where(eq(requests.id, requestId));

  if (edit.slots !== undefined) {
    const unique = [
      ...new Map(edit.slots.map((slot) => [`${slot.date}:${slot.periodNumber}`, slot])).values(),
    ];

    await db.delete(requestSlots).where(eq(requestSlots.requestId, requestId));

    await db.insert(requestSlots).values(unique.map((slot) => ({ requestId, ...slot })));
  }

  // A tutor who passed on it sees the changed request again.
  if (edit.chapterId !== undefined || edit.slots !== undefined) {
    await db.delete(requestOffers).where(eq(requestOffers.requestId, requestId));
  }

  await audit(db, actor.id, {
    action: "request.update",
    targetType: "request",
    targetId: requestId,
    before: request,
    after: edit,
  });

  return { ...request, ...edit, onlyTutorId: edit.targetTutorId ?? undefined };
}

/** Ends an exclusivity early: the request goes to every matching tutor now. */
export async function broadcastRequest(db: Db, actor: Viewer, requestId: string) {
  const request = await loadRequest(db, requestId);

  if (request.status !== "open") {
    throw new HTTPException(409, { message: "Cette demande n’est plus en attente." });
  }

  await db
    .update(requests)
    .set({ exclusiveUntil: null, broadcastAt: new Date() })
    .where(eq(requests.id, requestId));

  await audit(db, actor.id, {
    action: "request.broadcast",
    targetType: "request",
    targetId: requestId,
  });

  return request;
}

/** Puts a cancelled request back online, as long as one of its slots is still ahead. */
export async function reopenRequest(
  db: Db,
  calendar: SchoolCalendarData,
  actor: Viewer,
  requestId: string,
) {
  const request = await loadRequest(db, requestId);

  if (request.status !== "cancelled") {
    throw new HTTPException(409, { message: "Seule une demande annulée se rouvre." });
  }

  if (request.kind === "lesson") {
    const slots = await db.select().from(requestSlots).where(eq(requestSlots.requestId, requestId));

    if (!slots.some((slot) => isRequestableSlot(calendar, slot, 0))) {
      throw new HTTPException(409, {
        message: "Tous ses créneaux sont passés. Faites une nouvelle demande pour l’élève.",
      });
    }
  }

  await db
    .update(requests)
    .set({
      status: "open",
      lessonId: null,
      targetTutorId: null,
      exclusiveUntil: null,
      broadcastAt: new Date(),
      alertedAt: null,
    })
    .where(eq(requests.id, requestId));

  await audit(db, actor.id, {
    action: "request.reopen",
    targetType: "request",
    targetId: requestId,
  });

  return request;
}
