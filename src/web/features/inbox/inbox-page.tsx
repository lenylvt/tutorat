import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { HourglassIcon, InboxIcon } from "@/web/lib/icons";
import type { ReactNode } from "react";

import { useViewer } from "@/web/features/session";
import { formatCount } from "@/web/lib/format";
import { InfoHint } from "@/web/lib/screen/info-hint";
import { Page } from "@/web/lib/screen/page";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";

import { inboxCount, inboxQuery } from "./inbox-query";
import { LessonRequestCard } from "./lesson-request-card";
import { QuestionCard } from "./question-card";

function Group({
  title,
  hint,
  count,
  children,
}: {
  title: string;
  hint: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <div className="flex items-center gap-1">
        <h2 className="font-semibold text-lg">
          {title} <span className="text-muted-foreground tabular-nums">{formatCount(count)}</span>
        </h2>
        <InfoHint>{hint}</InfoHint>
      </div>
      {children}
    </section>
  );
}

/** Questions to answer by chat first (quick to take), then lesson requests grouped by slot. */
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
    <Page
      hint="Sur vos chapitres, et pour les séances sur vos heures libres."
      title="Demandes reçues"
    >
      {inbox.isPending && <LoadingRows count={4} />}
      {inbox.isError && <ErrorState error={inbox.error} onRetry={() => void inbox.refetch()} />}
      {inbox.data && inboxCount(inbox.data) === 0 && (
        <EmptyState
          action={
            <Button render={<Link to="/dispos" />} variant="outline">
              Revoir mes dispos
            </Button>
          }
          description="Les questions et les demandes de séance sur vos chapitres arriveront ici."
          icon={InboxIcon}
          title="Aucune demande pour l’instant"
        />
      )}
      {inbox.data && inbox.data.questions.length > 0 && (
        <Group
          count={inbox.data.questions.length}
          hint="Le premier tuteur qui répond ouvre le chat avec l’élève."
          title="Questions"
        >
          {inbox.data.questions.map((question) => (
            <QuestionCard key={question.id} question={question} />
          ))}
        </Group>
      )}
      {inbox.data && inbox.data.cards.length > 0 && (
        <Group
          count={inbox.data.cards.length}
          hint="Les élèves sur un même créneau peuvent être pris ensemble."
          title="Séances"
        >
          {inbox.data.cards.map((card) => (
            <LessonRequestCard card={card} key={card.key} />
          ))}
        </Group>
      )}
    </Page>
  );
}
