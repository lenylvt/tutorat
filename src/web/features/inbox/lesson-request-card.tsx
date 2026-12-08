import { FileRow } from "@/web/features/files";
import { formatAgo, formatDateTime, formatShortDay, formatTimeRange } from "@/web/lib/format";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";
import { Card, CardPanel } from "@/web/lib/ui/card";

import { AcceptDialog } from "./accept-dialog";
import type { InboxCard } from "./inbox-query";
import { useDeclineRequest } from "./use-inbox-actions";

/** One slot of one chapter, with every student who asked for it: they can be taken together. */
export function LessonRequestCard({ card }: { card: InboxCard }) {
  const decline = useDeclineRequest();

  return (
    <Card>
      <CardPanel className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="font-medium first-letter:uppercase">
              {formatShortDay(card.date)} · {formatTimeRange(card.startsAt, card.endsAt)}
            </span>
            <span className="text-muted-foreground text-sm">
              {card.subjectName} · {card.chapterTitle}
            </span>
          </div>
          {card.lessonId && <Badge variant="info">Séance déjà prévue</Badge>}
        </div>
        <ul className="flex flex-col divide-y rounded-xl border">
          {card.requests.map((request) => (
            <li className="flex flex-col gap-1 px-4 py-3" key={request.id}>
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{request.studentName}</span>
                {request.classCode && (
                  <span className="text-muted-foreground">{request.classCode}</span>
                )}
                {request.isForMe && <Badge variant="success">Vous a choisi</Badge>}
                <Button
                  aria-label={`Refuser la demande de ${request.studentName}`}
                  className="ms-auto"
                  onClick={() => decline.mutate(request.id)}
                  size="sm"
                  variant="ghost"
                >
                  Pas pour moi
                </Button>
              </span>
              <span className="text-muted-foreground text-sm">
                Demandé {formatAgo(request.askedAt)}
                {request.exclusiveUntil &&
                  ` · réservée pour vous jusqu’au ${formatDateTime(request.exclusiveUntil)}`}
              </span>
              {request.message && (
                <p className="whitespace-pre-wrap text-muted-foreground text-sm">
                  {request.message}
                </p>
              )}
              {request.files.map((file) => (
                <FileRow file={file} key={file.id} />
              ))}
            </li>
          ))}
        </ul>
        <AcceptDialog card={card} />
      </CardPanel>
    </Card>
  );
}
