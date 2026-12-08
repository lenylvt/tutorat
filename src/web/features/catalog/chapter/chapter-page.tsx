import { XIcon } from "@/web/lib/icons";
import { useQuery } from "@tanstack/react-query";

import { LEVEL_LABELS, TRACK_LABELS } from "@/shared/levels";
import { LessonRow } from "@/web/features/lessons";
import { PersonLink } from "@/web/features/links";
import { PersonCombobox } from "@/web/features/messages";
import { formatAgo } from "@/web/lib/format";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { chapterQuery } from "../catalog-queries";
import { useChapterTutors } from "./use-chapter-tutors";

const REQUEST_BADGES = {
  open: { label: "En attente", variant: "info" },
  accepted: { label: "Acceptée", variant: "success" },
  cancelled: { label: "Annulée", variant: "secondary" },
} as const;

const TUTOR_STATUS_LABELS = {
  none: "Plus tuteur",
  pending: "En vérification",
  active: "Actif",
} as const;

type Tutor = { id: string; name: string; tutorStatus: keyof typeof TUTOR_STATUS_LABELS };

/** Who tutors the chapter; the team adds a tutor by name or takes one away. */
function ChapterTutors({ chapterId, tutors }: { chapterId: string; tutors: Array<Tutor> }) {
  const { add, remove } = useChapterTutors(chapterId);

  return (
    <Section isFlush title={`Tuteurs (${tutors.length})`}>
      {tutors.length === 0 && (
        <p className="px-4 py-3 text-muted-foreground">
          Aucun tuteur n’a choisi ce chapitre : les demandes resteront sans réponse.
        </p>
      )}
      {tutors.map((tutor) => (
        <div className="flex min-h-11 items-center gap-3 px-4 py-2" key={tutor.id}>
          <span className="flex-1">
            <PersonLink id={tutor.id} name={tutor.name} />
          </span>
          {tutor.tutorStatus !== "active" && (
            <Badge variant="secondary">{TUTOR_STATUS_LABELS[tutor.tutorStatus]}</Badge>
          )}
          <Button
            aria-label={`Retirer ${tutor.name} de ce chapitre`}
            onClick={() => remove.mutate(tutor)}
            size="icon-sm"
            variant="ghost"
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      ))}
      <div className="px-4 py-3">
        <PersonCombobox
          label="Ajouter un tuteur"
          onPick={(person) => add.mutate({ id: person.id, name: person.name })}
          role="tutor"
        />
      </div>
    </Section>
  );
}

/** A chapter's file: who can tutor it, who asked for help on it, and its recent lessons. */
export function ChapterPage({ chapterId }: { chapterId: string }) {
  const chapter = useQuery(chapterQuery(chapterId));
  const data = chapter.data;

  return (
    <Page
      description={
        data
          ? `${data.subjectName} · ${LEVEL_LABELS[data.level]}${data.track ? ` · ${TRACK_LABELS[data.track]}` : ""}`
          : undefined
      }
      title={data?.title ?? "Chapitre"}
    >
      {chapter.isPending && <LoadingRows count={6} />}
      {chapter.isError && (
        <ErrorState error={chapter.error} onRetry={() => void chapter.refetch()} />
      )}
      {data && (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
          <ChapterTutors chapterId={chapterId} tutors={data.tutors} />
          <Section isFlush title="Demandes récentes">
            {data.requests.length === 0 && (
              <p className="px-4 py-3 text-muted-foreground">
                Personne n’a encore demandé d’aide sur ce chapitre.
              </p>
            )}
            {data.requests.map((request) => (
              <div className="flex min-h-11 items-center gap-3 px-4 py-2" key={request.id}>
                <span className="flex min-w-0 flex-1 flex-col">
                  <PersonLink id={request.studentId} name={request.studentName} />
                  <span className="text-muted-foreground text-sm">
                    {formatAgo(request.createdAt)}
                  </span>
                </span>
                <Badge variant={REQUEST_BADGES[request.status].variant}>
                  {REQUEST_BADGES[request.status].label}
                </Badge>
              </div>
            ))}
          </Section>
          <Section className="lg:col-span-2" isFlush title="Séances (90 derniers jours et à venir)">
            {data.lessons.length === 0 && (
              <p className="px-4 py-3 text-muted-foreground">
                Aucune séance sur ce chapitre pour l’instant.
              </p>
            )}
            {data.lessons.map((lesson) => (
              <LessonRow key={lesson.id} lesson={lesson} />
            ))}
          </Section>
        </div>
      )}
    </Page>
  );
}
