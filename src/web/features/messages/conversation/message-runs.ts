import type { ChatMessage } from "../message-queries";
import { dayOf } from "../message-time";

/** Messages from one person sent close together read as one block, like any messaging app. */
const RUN_GAP_MS = 5 * 60_000;

export type MessageRun = {
  key: string;
  authorId: string | null;
  authorName: string | null;
  isFromTeam: boolean;
  messages: Array<ChatMessage>;
};

export type MessageDay = { day: string; runs: Array<MessageRun> };

/** `breakBeforeId` starts a new block at that message, for the "Nouveaux messages" line. */
export function groupMessages(
  messages: ReadonlyArray<ChatMessage>,
  breakBeforeId: string | null = null,
) {
  const days: Array<MessageDay> = [];

  for (const message of messages) {
    const day = dayOf(message.createdAt);
    let current = days.at(-1);

    if (current?.day !== day) {
      current = { day, runs: [] };

      days.push(current);
    }

    const run = current.runs.at(-1);
    const previous = run?.messages.at(-1);

    const isSameRun =
      run !== undefined &&
      message.id !== breakBeforeId &&
      previous !== undefined &&
      run.authorId === message.authorId &&
      new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() < RUN_GAP_MS;

    if (isSameRun) {
      run.messages.push(message);
    } else {
      current.runs.push({
        key: message.id,
        authorId: message.authorId,
        authorName: message.authorName,
        isFromTeam: message.isFromTeam,
        messages: [message],
      });
    }
  }

  return days;
}
