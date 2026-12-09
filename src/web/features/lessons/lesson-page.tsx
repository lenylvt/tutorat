import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarPlusIcon, MessagesSquareIcon, UndoIcon } from "@/web/lib/icons";
import { useState } from "react";
import type { ReactNode } from "react";

import { OPEN_HOURS_NAME } from "@/shared/open-hours-name";
import { downloadLessonIcs } from "@/web/features/agenda";
import { FileRow } from "@/web/features/files";
import { ChapterLink, GroupLink, PersonLink, RoomLink } from "@/web/features/links";
import { useSession, useViewer } from "@/web/features/session";
import { formatCountOf, formatDateTime } from "@/web/lib/format";
import { toastUndo } from "@/web/lib/toast-error";
import { todayInParis } from "@/web/lib/today";
import { ActionRow } from "@/web/lib/screen/action-row";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { CancelDialog } from "./cancel-dialog";
import { LessonAsks } from "./lesson-asks";
import { lessonQuery } from "./lesson-queries";
import type { LessonDetail } from "./lesson-queries";
import { LateMenu } from "./late-menu";
import { lessonWhen } from "./lesson-when";
import { PublishContent } from "./publish-content";
import { ReportDialog } from "./report-dialog";
import { TeamHistory } from "./team-history";
import { useCancelLesson } from "./use-cancel-lesson";
import { useRejoinLesson } from "./use-rejoin-lesson";

function Summary({ lesson }: { lesson: LessonDetail }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
      <dt className="text-muted-foreground">Quand</dt>
      <dd className="tabular-nums">{lessonWhen(lesson)}</dd>
      <dt className="text-muted-foreground">Chapitre</dt>
      <dd>
        {lesson.subjectName} ·{" "}
        {lesson.chapterId && lesson.chapterTitle ? (
          <ChapterLink id={lesson.chapterId} title={lesson.chapterTitle} />
        ) : (
          "Plusieurs chapitres"
        )}
      </dd>
      {lesson.openHour && (
        <>
          <dt className="text-muted-foreground">{OPEN_HOURS_NAME}</dt>
          <dd className="flex flex-col gap-1">
            <span className="tabular-nums">
              {formatCountOf(
                lesson.students.filter((student) => !student.isCancelled).length,
                "inscrit",
              )}{" "}
              sur {formatCountOf(lesson.openHour.capacity, "place")}
            </span>
            {lesson.openHour.description && (
              <span className="text-muted-foreground">{lesson.openHour.description}</span>
            )}
          </dd>
        </>
      )}
      {lesson.groupId && lesson.groupName && (
        <>
          <dt className="text-muted-foreground">Groupe</dt>
          <dd>
            <GroupLink id={lesson.groupId} name={lesson.groupName} />
          </dd>
        </>
      )}
      <dt className="text-muted-foreground">Salle</dt>
      <dd className="flex flex-wrap items-center gap-2">
        {lesson.roomId && lesson.roomName ? (
          <RoomLink id={lesson.roomId} name={lesson.roomName} />
        ) : (
          "À venir"
        )}
        {lesson.isRoomPending && <Badge variant="info">Salle en attente</Badge>}
        {lesson.roomDirections && (
          <span className="basis-full text-muted-foreground">{lesson.roomDirections}</span>
        )}
      </dd>
      <dt className="text-muted-foreground">Tuteur</dt>
      <dd>
        <PersonLink id={lesson.tutor.id} name={lesson.tutor.name} />
      </dd>
      <dt className="text-muted-foreground">Élèves</dt>
      <dd className="flex flex-col">
        {lesson.students.length === 0 && <span className="text-muted-foreground">Aucun élève</span>}
        {lesson.students.map((student) => (
          <span
            className={student.isCancelled ? "text-muted-foreground line-through" : undefined}
            key={student.id}
          >
            <PersonLink id={student.id} name={student.name} />
            {student.classCode && (
              <span className="text-muted-foreground"> ({student.classCode})</span>
            )}
          </span>
        ))}
      </dd>
    </dl>
  );
}

function Actions({ lesson }: { lesson: LessonDetail }) {
  const viewer = useViewer();
  const { features } = useSession();
  const cancel = useCancelLesson(lesson.id);
  const rejoin = useRejoinLesson(lesson.id);
  const mySeat = lesson.students.find((student) => student.id === viewer.id);
  // The page's time of opening is enough to tell whether the lesson is over.
  const [openedAt] = useState(() => Date.now());

  // By the clock when the period's times are known: a lesson over this morning is past already.
  const hasEnded = lesson.endsAt
    ? new Date(lesson.endsAt).getTime() <= openedAt
    : lesson.date < todayInParis();

  const isUpcoming = lesson.status === "scheduled" && !hasEnded;

  const canCancel =
    isUpcoming && (lesson.myRole !== "student" || (mySeat !== undefined && !mySeat.isCancelled));

  const isWhole = lesson.myRole !== "student";

  const isAttending = lesson.myRole === "tutor" || (mySeat !== undefined && !mySeat.isCancelled);

  const canRejoin = isUpcoming && lesson.myRole === "student" && mySeat?.isCancelled === true;

  // The last student leaving cancels a tutor's lesson: then there is nothing to come back to.
  const isLastStudent =
    !lesson.groupId &&
    !lesson.openHour &&
    lesson.students.every((student) => student.isCancelled || student.id === viewer.id);

  function cancelSeatOrLesson(note: string) {
    cancel.mutate(note, {
      onSuccess: () => {
        if (!isWhole && !isLastStudent) {
          toastUndo("Votre place est libérée", () => rejoin.mutate());
        }
      },
    });
  }

  return (
    <ActionRow
      danger={
        <>
          {canCancel && (
            <CancelDialog
              confirmLabel={isWhole ? "Annuler la séance" : "Je ne viendrai pas"}
              description={
                isWhole
                  ? "Les élèves sont prévenus et leur demande est proposée aux autres tuteurs."
                  : "Le tuteur est prévenu. Vous pourrez redemander de l’aide quand vous voulez."
              }
              onConfirm={cancelSeatOrLesson}
              title={isWhole ? "Annuler la séance ?" : "Annuler votre venue ?"}
              triggerLabel={isWhole ? "Annuler la séance" : "Je ne viendrai pas"}
            />
          )}
          {features.reports && lesson.myRole !== "team" && !isUpcoming && (
            <ReportDialog lessonId={lesson.id} />
          )}
        </>
      }
    >
      {canRejoin && (
        <Button disabled={rejoin.isPending} onClick={() => rejoin.mutate()}>
          <UndoIcon aria-hidden="true" />
          Finalement je viens
        </Button>
      )}
      {lesson.conversationId && (
        <Button
          render={
            <Link
              params={{ conversationId: lesson.conversationId }}
              to="/messages/$conversationId"
            />
          }
        >
          <MessagesSquareIcon aria-hidden="true" />
          Ouvrir le chat
        </Button>
      )}
      {isUpcoming && isAttending && lesson.conversationId && lesson.date === todayInParis() && (
        <LateMenu conversationId={lesson.conversationId} />
      )}
      {isUpcoming && isAttending && lesson.startsAt !== null && (
        <Button onClick={() => downloadLessonIcs(lesson, viewer.id)} variant="outline">
          <CalendarPlusIcon aria-hidden="true" />
          Ajouter à mon agenda
        </Button>
      )}
    </ActionRow>
  );
}

type LessonContentProps = {
  lesson: LessonDetail;
  teamTools?: (lesson: LessonDetail) => ReactNode;
};

function LessonContent({ lesson, teamTools }: LessonContentProps) {
  return (
    <>
      <Section title="Séance">
        <div className="flex flex-col gap-4">
          {lesson.status === "cancelled" && (
            <Badge className="self-start" variant="warning">
              Séance annulée
            </Badge>
          )}
          <Summary lesson={lesson} />
          <Actions lesson={lesson} />
        </div>
      </Section>
      {lesson.team && teamTools?.(lesson)}
      <LessonAsks asks={lesson.asks} />
      <Section title="Contenu de séance">
        <div className="flex flex-col gap-4">
          {lesson.contents.length === 0 && lesson.files.length === 0 && (
            <p className="text-muted-foreground">
              {lesson.myRole === "tutor"
                ? "Publiez vos notes et les photos du tableau après la séance."
                : "Le tuteur n’a encore rien publié."}
            </p>
          )}
          {lesson.contents.map((content) => (
            <article className="flex flex-col gap-1" key={content.id}>
              <p className="whitespace-pre-wrap">{content.body}</p>
              <p className="text-muted-foreground text-sm">
                {content.authorName} · {formatDateTime(content.createdAt)}
              </p>
            </article>
          ))}
          {lesson.files.length > 0 && (
            <div className="flex flex-col divide-y">
              {lesson.files.map((file) => (
                <FileRow file={file} key={file.id} />
              ))}
            </div>
          )}
          {lesson.myRole === "tutor" && !lesson.isArchived && (
            <PublishContent lessonId={lesson.id} subjectId={lesson.subjectId} />
          )}
        </div>
      </Section>
      {lesson.team && <TeamHistory history={lesson.team} />}
    </>
  );
}

type LessonPageProps = {
  lessonId: string;
  /** The team's tools, from a feature that itself shows lessons: passed in to avoid a cycle. */
  teamTools?: (lesson: LessonDetail) => ReactNode;
};

export function LessonPage({ lessonId, teamTools }: LessonPageProps) {
  const lesson = useQuery(lessonQuery(lessonId));

  return (
    <Page
      title={
        lesson.data
          ? `${lesson.data.subjectName} · ${lesson.data.chapterTitle ?? lesson.data.groupName ?? (lesson.data.openHour ? OPEN_HOURS_NAME : "Séance")}`
          : "Séance"
      }
    >
      {lesson.isPending && <LoadingRows count={5} />}
      {lesson.isError && <ErrorState error={lesson.error} onRetry={() => void lesson.refetch()} />}
      {lesson.data && <LessonContent lesson={lesson.data} teamTools={teamTools} />}
    </Page>
  );
}
