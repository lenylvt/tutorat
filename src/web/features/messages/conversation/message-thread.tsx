import { useEffect, useRef, useState } from "react";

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
};

function sendStatus(messageId: string, waitingIds: ReadonlySet<string> | undefined) {
  if (waitingIds?.has(messageId)) {
    return "En attente du réseau…";
  }

  return messageId.startsWith("pending-") ? "Envoi…" : null;
}

/** Days, then blocks of one person's messages, newest at the bottom; follows new messages. */
export function MessageThread({ conversation, waitingIds, onDelete }: MessageThreadProps) {
  const viewer = useViewer();
  const endRef = useRef<HTMLDivElement>(null);
  const [today] = useState(() => dayOf(new Date()));
  const [yesterday] = useState(() => dayOf(new Date(Date.now() - 86_400_000)));
  const count = conversation.messages.length;
  const isGroupChat = conversation.members.length > 2 || conversation.type !== "direct";

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [count]);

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
      {groupMessages(conversation.messages).map((day) => (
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
              <div
                className={cn("flex flex-col gap-1", isMine ? "items-end" : "items-start")}
                key={run.key}
              >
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
                    />
                  ))}
                </div>
                {last && (
                  <span className="px-1 text-muted-foreground text-xs tabular-nums">
                    {sendStatus(last.id, waitingIds) ?? formatClock(last.createdAt)}
                  </span>
                )}
              </div>
            );
          })}
        </section>
      ))}
      <div ref={endRef} />
    </div>
  );
}
