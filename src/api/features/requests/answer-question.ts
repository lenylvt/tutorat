import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import {
  chapters,
  conversations,
  messages,
  requestOffers,
  requests,
  tutorChapters,
} from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import type { Viewer } from "../../lib/viewer";
import { findOrCreateDirect } from "../conversations/direct-conversations";
import { copyFileLinks } from "../files/file-links";
import { publishLive } from "../live/publish-live";
import { notify } from "../notifications/notify";
import { publishRequestChange } from "./publish-request-change";
import { isVisibleTo } from "./request-visibility";

async function loadQuestion(db: Db, viewer: Viewer, requestId: string, isTeamActing: boolean) {
  const [row] = await db
    .select({ request: requests, chapterTitle: chapters.title })
    .from(requests)
    .innerJoin(chapters, eq(chapters.id, requests.chapterId))
    .where(and(eq(requests.id, requestId), eq(requests.kind, "chat")));

  if (!row || row.request.studentId === viewer.id) {
    throw new HTTPException(404, { message: "Question introuvable." });
  }

  const [teaches] = await db
    .select()
    .from(tutorChapters)
    .where(
      and(eq(tutorChapters.tutorId, viewer.id), eq(tutorChapters.chapterId, row.request.chapterId)),
    );

  const [declined] = await db
    .select()
    .from(requestOffers)
    .where(and(eq(requestOffers.requestId, requestId), eq(requestOffers.tutorId, viewer.id)));

  // The team hands a question to any tutor, past a refusal or another tutor's exclusivity.
  const isOffered = teaches && !declined && isVisibleTo(row.request, viewer.id, new Date());

  if (!isTeamActing && !isOffered) {
    throw new HTTPException(403, { message: "Cette question ne vous est pas proposée." });
  }

  return row;
}

/**
 * The first tutor to answer takes the question: it is claimed, a chat with the student opens (or
 * the one they already share), and the question lands in it as the student's first message, tied
 * to the chapter. Runs in the booking desk, so two tutors cannot both take it.
 */
export async function answerQuestion(
  env: Env,
  db: Db,
  viewer: Viewer,
  requestId: string,
  isTeamActing = false,
) {
  if (viewer.tutorStatus !== "active" && !isTeamActing) {
    throw new HTTPException(403, { message: "Votre profil de tuteur n’est pas encore validé." });
  }

  const { request, chapterTitle } = await loadQuestion(db, viewer, requestId, isTeamActing);

  const [claimed] = await db
    .update(requests)
    .set({ status: "accepted" })
    .where(and(eq(requests.id, requestId), eq(requests.status, "open")))
    .returning({ id: requests.id });

  if (!claimed) {
    throw new HTTPException(409, { message: "Un autre tuteur a déjà répondu à cette question." });
  }

  const conversationId = await findOrCreateDirect(db, viewer.id, request.studentId);

  const [first] = await db
    .insert(messages)
    .values({
      conversationId,
      authorId: request.studentId,
      body: request.message ?? chapterTitle,
      linkType: "chapter",
      linkId: request.chapterId,
    })
    .returning({ id: messages.id, createdAt: messages.createdAt });

  if (first) {
    await copyFileLinks(
      db,
      { targetType: "request", targetId: requestId },
      { targetType: "message", targetId: first.id },
    );
  }

  await db
    .update(conversations)
    .set({ lastMessageAt: first?.createdAt ?? new Date() })
    .where(eq(conversations.id, conversationId));

  await db.update(requests).set({ conversationId }).where(eq(requests.id, requestId));

  return {
    conversationId,
    afterResponse: async () => {
      await publishRequestChange(env, db, { chapterId: request.chapterId, studentIds: [] });

      await publishLive(env, [viewer.id], ["conversations", "requests"]);

      await notify(env, db, [request.studentId], "request_accepted", {
        title: "Un tuteur répond à votre question",
        body: `${viewer.name} · ${chapterTitle}`,
        link: `/messages/${conversationId}`,
      });
    },
  };
}
