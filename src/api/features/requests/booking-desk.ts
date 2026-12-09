import { DurableObject } from "cloudflare:workers";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { z } from "zod";

import type { acceptRequestsSchema } from "../../../shared/requests";
import { getDb } from "../../lib/db";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import type { Viewer } from "../../lib/viewer";
import { cancelLesson } from "../lessons/cancel-lesson";
import { rejoinLesson } from "../lessons/rejoin-lesson";
import { acceptRequests } from "./accept";
import { answerQuestion } from "./answer-question";

type Refusal = { isDone: false; status: ContentfulStatusCode; message: string };

/**
 * One for the whole school: acceptances, answered questions, cancellations and returns run here
 * one after the other. Each
 * checks the tutor's time, the room's seats and the lesson's state before it writes, so two
 * people acting at the same second could otherwise both fill the last seats of a room, both take
 * the same request, or add a student to a lesson being cancelled.
 */
export class BookingDesk extends DurableObject<Env> {
  // D1 calls let other requests in while one waits, so the order is kept by hand.
  private queue: Promise<unknown> = Promise.resolve();

  async accept(
    viewer: Viewer,
    acceptance: z.infer<typeof acceptRequestsSchema>,
    isTeamActing = false,
  ) {
    return this.inTurn(async () => {
      const db = getDb(this.env.DB);

      const result = await acceptRequests(
        this.env,
        db,
        await loadSchoolCalendar(db),
        viewer,
        acceptance,
        isTeamActing,
      );

      this.afterTurn(result.afterResponse());

      return { isDone: true, lessonId: result.lessonId } as const;
    });
  }

  async answerQuestion(viewer: Viewer, requestId: string, isTeamActing = false) {
    return this.inTurn(async () => {
      const result = await answerQuestion(
        this.env,
        getDb(this.env.DB),
        viewer,
        requestId,
        isTeamActing,
      );

      this.afterTurn(result.afterResponse());

      return { isDone: true, conversationId: result.conversationId } as const;
    });
  }

  async cancelLesson(viewer: Viewer, lessonId: string, note: string) {
    return this.inTurn(async () => {
      const afterResponse = await cancelLesson(
        this.env,
        getDb(this.env.DB),
        viewer,
        lessonId,
        note,
      );

      this.afterTurn(afterResponse());

      return { isDone: true } as const;
    });
  }

  // HTTP errors become plain results: an exception thrown over RPC loses its status.
  async rejoinLesson(viewer: Viewer, lessonId: string) {
    return this.inTurn(async () => {
      const db = getDb(this.env.DB);

      const afterResponse = await rejoinLesson(
        this.env,
        db,
        await loadSchoolCalendar(db),
        viewer,
        lessonId,
      );

      this.afterTurn(afterResponse());

      return { isDone: true } as const;
    });
  }

  private async inTurn<Done>(task: () => Promise<Done>) {
    const turn = this.queue.then(async () => {
      try {
        return await task();
      } catch (error) {
        if (error instanceof HTTPException) {
          return { isDone: false, status: error.status, message: error.message } satisfies Refusal;
        }

        throw error;
      }
    });

    this.queue = turn.catch(() => undefined);

    return turn;
  }

  // Notifications leave the queue: the next person does not wait for pushes and mails.
  private afterTurn(work: Promise<unknown>) {
    this.ctx.waitUntil(
      work.catch((error: unknown) => {
        console.error(error);
      }),
    );
  }
}
