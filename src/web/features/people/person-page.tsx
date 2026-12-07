import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { LEVEL_LABELS } from "@/shared/levels";
import { LessonRow } from "@/web/features/lessons";
import { ConversationRow } from "@/web/features/messages";
import { GroupLink } from "@/web/features/links";
import { useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { auditLabel } from "@/web/lib/audit-labels";
import { formatDateTime, formatShortDay } from "@/web/lib/format";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { toastError } from "@/web/lib/toast-error";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { personQuery } from "./people-queries";
import type { PersonFile } from "./people-queries";
import { PersonActions } from "./person-actions";
import { PersonEditor } from "./person-editor";

const DAYS = ["", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];

function Nothing({ children }: { children: string }) {
  return <p className="px-4 py-3 text-muted-foreground">{children}</p>;
}

function Suspensions({ file }: { file: PersonFile }) {
  const queryClient = useQueryClient();

  const lift = useMutation({
    mutationFn: async (suspensionId: string) =>
      call(
        api.api.team.people[":id"].suspensions[":suspensionId"].lift.$post({
          param: { id: file.person.id, suspensionId },
        }),
      ),
    onError: (error) => toastError(error),
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["team", "people"] }),
  });

  return (
    <Section isFlush title="Suspensions">
      {file.suspensions.length === 0 && <Nothing>Aucune suspension.</Nothing>}
      {file.suspensions.map(({ suspension, createdByName }) => (
        <div className="flex flex-col gap-1 px-4 py-3" key={suspension.id}>
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={suspension.liftedAt ? "secondary" : "warning"}>
              {suspension.kind === "blocked" ? "Blocage" : "Suspension"}
              {suspension.endsOn && ` jusqu’au ${formatShortDay(suspension.endsOn)}`}
            </Badge>
            <span className="text-muted-foreground text-sm">
              par {createdByName} · {formatDateTime(suspension.createdAt)}
              {suspension.liftedAt && " · levée"}
            </span>
          </span>
          <p>Raison interne : {suspension.internalReason}</p>
          <p className="text-muted-foreground">Message : {suspension.messageToUser}</p>
          {!suspension.liftedAt && (
            <Button
              className="self-start"
              onClick={() => lift.mutate(suspension.id)}
              size="sm"
              variant="outline"
            >
              Lever la suspension
            </Button>
          )}
        </div>
      ))}
    </Section>
  );
}

function PersonContent({ file }: { file: PersonFile }) {
  const viewer = useViewer();
  const { person } = file;
  const canEdit = viewer.roles.includes("admin") || viewer.roles.includes("staff");

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Section
        className="lg:col-span-2"
        description={`${person.identifiant}@monlycee.net${person.level ? ` · ${LEVEL_LABELS[person.level]}` : ""}${person.className ? ` · ${person.className}` : ""}`}
        title="Profil"
      >
        <div className="flex flex-col gap-5">
          <PersonActions person={person} />
          {canEdit ? (
            <PersonEditor person={person} />
          ) : (
            <p className="text-muted-foreground">
              Le staff et l’admin modifient la fiche ; vous pouvez suspendre.
            </p>
          )}
        </div>
      </Section>
      <Suspensions file={file} />
      <Section isFlush title="Chapitres maîtrisés">
        {file.chapters.length === 0 && <Nothing>Aucun chapitre déclaré.</Nothing>}
        {file.chapters.map((chapter) => (
          <Link
            className="block px-4 py-2.5 hover:underline"
            key={chapter.id}
            params={{ chapterId: chapter.id }}
            to="/equipe/chapitres/$chapterId"
          >
            {chapter.subjectName} · {chapter.title}{" "}
            <span className="text-muted-foreground">
              ({chapter.level === "2nde" ? "2nde" : "1re"})
            </span>
          </Link>
        ))}
      </Section>
      <Section title="Dispos">
        {file.availabilities.length === 0 ? (
          <p className="text-muted-foreground">Aucune dispo déclarée.</p>
        ) : (
          <p className="tabular-nums">
            {file.availabilities
              .toSorted(
                (a, b) =>
                  a.week.localeCompare(b.week) ||
                  a.dayOfWeek - b.dayOfWeek ||
                  a.periodNumber - b.periodNumber,
              )
              .map((slot) => `${slot.week} ${DAYS[slot.dayOfWeek] ?? ""} ${slot.periodNumber}`)
              .join(" · ")}
          </p>
        )}
      </Section>
      <Section className="lg:col-span-2" isFlush title="Séances">
        {file.lessons.length === 0 && <Nothing>Aucune séance.</Nothing>}
        {file.lessons.map((lesson) => (
          <LessonRow key={lesson.id} lesson={lesson} />
        ))}
      </Section>
      <Section isFlush title="Demandes">
        {file.requests.length === 0 && <Nothing>Aucune demande.</Nothing>}
        {file.requests.map((request) => (
          <div className="flex items-center justify-between gap-2 px-4 py-2.5" key={request.id}>
            <span className="min-w-0 truncate">{request.chapterTitle}</span>
            <span className="shrink-0 text-muted-foreground text-sm">
              {formatDateTime(request.createdAt)}
            </span>
          </div>
        ))}
      </Section>
      <Section isFlush title="Groupes">
        {file.groups.length === 0 && <Nothing>Aucun groupe.</Nothing>}
        {file.groups.map((group) => (
          <div className="px-4 py-2.5" key={group.id}>
            <GroupLink id={group.id} name={group.name} />
            {group.tutorId === person.id && (
              <span className="text-muted-foreground"> · tuteur</span>
            )}
          </div>
        ))}
      </Section>
      <Section isFlush title="Conversations">
        {file.conversations.length === 0 && <Nothing>Aucune conversation.</Nothing>}
        {file.conversations.map((conversation) => (
          <ConversationRow conversation={conversation} key={conversation.id} />
        ))}
      </Section>
      <Section isFlush title="Annulations">
        {file.cancellations.length === 0 && <Nothing>Aucune annulation.</Nothing>}
        {file.cancellations.map((cancellation) => (
          <div className="flex flex-col px-4 py-2.5" key={cancellation.id}>
            <span>
              {formatDateTime(cancellation.createdAt)}
              {cancellation.lessonId && (
                <>
                  {" · "}
                  <Link
                    className="underline-offset-4 hover:underline"
                    params={{ lessonId: cancellation.lessonId }}
                    to="/seances/$lessonId"
                  >
                    la séance
                  </Link>
                </>
              )}
            </span>
            {cancellation.note && (
              <span className="text-muted-foreground">« {cancellation.note} »</span>
            )}
          </div>
        ))}
      </Section>
      <Section isFlush title="Signalements écrits">
        {file.reports.length === 0 && <Nothing>Aucun signalement.</Nothing>}
        {file.reports.map((report) => (
          <div className="flex flex-col px-4 py-2.5" key={report.id}>
            <span className="text-muted-foreground text-sm">
              {formatDateTime(report.createdAt)}
            </span>
            <p className="whitespace-pre-wrap">{report.body}</p>
          </div>
        ))}
      </Section>
      <Section isFlush title="Journal">
        {file.journal.length === 0 && <Nothing>Aucune action de l’équipe.</Nothing>}
        {file.journal.map(({ entry, actorName }) => (
          <div className="flex items-center justify-between gap-2 px-4 py-2.5" key={entry.id}>
            <span>
              {auditLabel(entry.action)}
              {actorName && <span className="text-muted-foreground"> · {actorName}</span>}
            </span>
            <span className="shrink-0 text-muted-foreground text-sm">
              {formatDateTime(entry.createdAt)}
            </span>
          </div>
        ))}
      </Section>
    </div>
  );
}

export function PersonPage({ userId }: { userId: string }) {
  const file = useQuery(personQuery(userId));

  return (
    <Page title={file.data?.person.name ?? "Personne"}>
      {file.isPending && <LoadingRows count={8} />}
      {file.isError && <ErrorState error={file.error} onRetry={() => void file.refetch()} />}
      {file.data && <PersonContent file={file.data} />}
    </Page>
  );
}
