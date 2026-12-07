import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { HourglassIcon, InboxIcon } from "lucide-react";

import { useViewer } from "@/web/features/session";
import { formatShortDay, formatTimeRange } from "@/web/lib/format";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { AcceptDialog } from "./accept-dialog";
import { inboxQuery } from "./inbox-query";
import type { InboxCard } from "./inbox-query";
import { useDeclineRequest } from "./use-inbox-actions";

function RequestCard({ card }: { card: InboxCard }) {
  const decline = useDeclineRequest();

  return (
    <Section
      action={card.lessonId ? <Badge variant="info">Séance déjà prévue</Badge> : undefined}
      description={`${formatShortDay(card.date)} · ${formatTimeRange(card.startsAt, card.endsAt)}`}
      title={`${card.subjectName} · ${card.chapterTitle}`}
    >
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-3">
          {card.requests.map((request) => (
            <li className="flex flex-col gap-1" key={request.id}>
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{request.studentName}</span>
                {request.classCode && (
                  <span className="text-muted-foreground">({request.classCode})</span>
                )}
                {request.isForMe && <Badge variant="success">Vous a choisi</Badge>}
              </span>
              {request.message && <p className="whitespace-pre-wrap text-sm">{request.message}</p>}
              {card.requests.length === 1 && (
                <Button
                  className="self-start"
                  onClick={() => decline.mutate(request.id)}
                  size="sm"
                  variant="ghost"
                >
                  Pas pour moi
                </Button>
              )}
            </li>
          ))}
        </ul>
        <AcceptDialog card={card} />
      </div>
    </Section>
  );
}

/** Requests matching the tutor's chapters and free slots, grouped so several can be taken at once. */
export function InboxPage() {
  const viewer = useViewer();
  const inbox = useQuery({ ...inboxQuery, enabled: viewer.tutorStatus === "active" });

  if (viewer.tutorStatus === "pending") {
    return (
      <Page title="Demandes reçues">
        <EmptyState
          description="L’équipe vérifie votre profil. En attendant, complétez vos chapitres et vos dispos."
          icon={HourglassIcon}
          title="Vérification en cours par l’équipe"
        />
      </Page>
    );
  }

  return (
    <Page title="Demandes reçues">
      {inbox.isPending && <LoadingRows count={4} />}
      {inbox.isError && <ErrorState error={inbox.error} onRetry={() => void inbox.refetch()} />}
      {inbox.data?.length === 0 && (
        <EmptyState
          action={
            <Button render={<Link to="/dispos" />} variant="outline">
              Revoir mes dispos
            </Button>
          }
          description="Les demandes sur vos chapitres et vos créneaux libres arriveront ici."
          icon={InboxIcon}
          title="Aucune demande pour l’instant"
        />
      )}
      {inbox.data?.map((card) => (
        <RequestCard card={card} key={card.key} />
      ))}
    </Page>
  );
}
