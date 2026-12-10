import { useState } from "react";
import type { Ref } from "react";

import type { Reaction } from "@/shared/reactions";
import { useViewer } from "@/web/features/session";
import { cn } from "@/web/lib/cn";
import { Badge } from "@/web/lib/ui/badge";

import { MessageBubble } from "./bubble/message-bubble";
import type { Conversation } from "../message-queries";
import { groupMessages } from "./message-runs";
import { dayOf, formatClock, formatDayHeading } from "../message-time";

type MessageThreadProps = {
  conversation: Conversation;
  /** Messages of this person that cannot leave until the network is back. */
  waitingIds?: ReadonlySet<string>;
  onDelete?: (messageId: string) => void;
  /** Absent when the reader may not write here. */
  onReply?: (message: Conversation["messages"][number]) => void;
  /** Absent when the reader may not write here, so may not react either. */
  onReact?: (messageId: string, reaction: Reaction, isOn: boolean) => void;
  /** What the find bar looks for and the message it is on, when it is open. */
  search?: { query: string; currentId: string | null };
  /** Where the "Nouveaux messages" line goes, and the refs the thread follows by. */
  firstUnreadId: string | null;
  unreadRef: Ref<HTMLDivElement>;
  endRef: Ref<HTMLDivElement>;
};

function sendStatus(messageId: string, waitingIds: ReadonlySet<string> | undefined) {
  if (waitingIds?.has(messageId)) {
    return "En attente du réseau…";
  }

  return messageId.startsWith("pending-") ? "Envoi…" : null;
}

/** Days, then blocks of one person's messages, newest at the bottom. */
export function MessageThread({
  conversation,
  waitingIds,
  onDelete,
  onReply,
  onReact,
  search,
  firstUnreadId,
  unreadRef,
  endRef,
}: MessageThreadProps) {
  const viewer = useViewer();
  const [today] = useState(() => dayOf(new Date()));
  const [yesterday] = useState(() => dayOf(new Date(Date.now() - 86_400_000)));
  const count = conversation.messages.length;
  const { seenUpTo } = conversation;

  const lastSent = conversation.messages.findLast(
    (message) => message.authorId === viewer.id && !message.id.startsWith("pending-"),
  );

  // Under the reader's latest message only, like any messenger: older ones were seen before it.
  const seenId =
    lastSent && seenUpTo !== null && new Date(seenUpTo) >= new Date(lastSent.createdAt)
      ? lastSent.id
      : null;

  const isGroupChat = conversation.members.length > 2 || conversation.type !== "direct";

  if (count === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-1 px-6 py-16 text-center">
        <p className="font-medium">Pas encore de message</p>
        <p className="text-muted-foreground text-sm">
          {conversation.canWrite
            ? "Écrivez le premier en bas de l’écran."
            : "Les messages apparaîtront ici."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6 px-4 py-5 lg:px-8">
      {groupMessages(conversation.messages, firstUnreadId).map((day) => (
        <section
          aria-label={formatDayHeading(day.day, today, yesterday)}
          className="flex flex-col gap-4"
          key={day.day}
        >
          <h2 className="self-center rounded-full bg-muted px-3 py-0.5 text-muted-foreground text-xs first-letter:uppercase">
            {formatDayHeading(day.day, today, yesterday)}
          </h2>
          {day.runs.map((run) => {
            const isMine = run.authorId === viewer.id;
            const last = run.messages.at(-1);

            return (
              <div className="flex flex-col gap-4" key={run.key}>
                {run.key === firstUnreadId && (
                  <div
                    className="flex items-center gap-3 text-muted-foreground text-xs"
                    ref={unreadRef}
                    role="separator"
                  >
                    <span aria-hidden="true" className="h-px flex-1 bg-border" />
                    Nouveaux messages
                    <span aria-hidden="true" className="h-px flex-1 bg-border" />
                  </div>
                )}
                <div className={cn("flex flex-col gap-1", isMine ? "items-end" : "items-start")}>
                  {!isMine && (isGroupChat || run.isFromTeam) && (
                    <span className="flex items-center gap-1.5 px-1 text-muted-foreground text-xs">
                      {run.authorName ?? "Compte supprimé"}
                      {run.isFromTeam && <Badge variant="outline">Équipe</Badge>}
                    </span>
                  )}
                  <div className="flex w-full flex-col gap-0.5">
                    {run.messages.map((message) => (
                      <MessageBubble
                        isMine={isMine}
                        key={message.id}
                        message={message}
                        onDelete={onDelete ? () => onDelete(message.id) : undefined}
                        onReply={onReply ? () => onReply(message) : undefined}
                        onReact={
                          onReact && !isMine
                            ? (reaction, isOn) => onReact(message.id, reaction, isOn)
                            : undefined
                        }
                        search={
                          search && {
                            query: search.query,
                            isCurrent: message.id === search.currentId,
                          }
                        }
                      />
                    ))}
                  </div>
                  {last && (
                    <span className="px-1 text-muted-foreground text-xs tabular-nums">
                      {sendStatus(last.id, waitingIds) ?? formatClock(last.createdAt)}
                      {last.id === seenId && " · Vu"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      ))}
      <div ref={endRef} />
    </div>
  );
}
