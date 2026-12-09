import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { MessagesSquareIcon, PencilIcon } from "@/web/lib/icons";
import { useState } from "react";

import { FilePicker, FileRow } from "@/web/features/files";
import { LessonRow } from "@/web/features/lessons";
import { PersonLink } from "@/web/features/links";
import { isTeam } from "@/shared/roles";
import { useSchool, useViewer } from "@/web/features/session";
import { TeamGroupActions } from "@/web/features/team-booking";
import { ActionRow } from "@/web/lib/screen/action-row";
import { toastUndo } from "@/web/lib/toast-error";
import { Page } from "@/web/lib/screen/page";
import { todayInParis } from "@/web/lib/today";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/web/lib/ui/alert-dialog";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import {
  useAddGroupFiles,
  useArchiveGroup,
  useReopenGroup,
  useRespondToGroup,
} from "./group-actions";
import { GroupForm } from "./form/group-form";
import type { GroupStepSlug } from "./new-group-search";
import { groupQuery } from "./group-queries";
import type { GroupDetail } from "./group-queries";
import { describeSchedule } from "./week-rule-labels";

const MEMBER_STATUS = { invited: "Invité", accepted: "A accepté", declined: "A refusé" } as const;

function Invitation({ group }: { group: GroupDetail }) {
  const respond = useRespondToGroup(group.id);

  return (
    <Section
      description={`${group.tutorName} vous invite à rejoindre ce groupe.`}
      title="Invitation"
    >
      <div className="flex gap-2 max-sm:*:flex-1">
        <Button onClick={() => respond.mutate(true)}>Rejoindre le groupe</Button>
        <Button onClick={() => respond.mutate(false)} variant="ghost">
          Refuser
        </Button>
      </div>
    </Section>
  );
}

/** A student's answer stays open: one who joined can leave, one who declined can still join. */
function Membership({ group }: { group: GroupDetail }) {
  const respond = useRespondToGroup(group.id);

  if (group.myStatus === "accepted") {
    return (
      <Button
        onClick={() =>
          respond.mutate(false, {
            onSuccess: () => toastUndo("Vous avez quitté le groupe", () => respond.mutate(true)),
          })
        }
        variant="ghost"
      >
        Quitter le groupe
      </Button>
    );
  }

  return (
    <Button onClick={() => respond.mutate(true)} variant="outline">
      Rejoindre le groupe
    </Button>
  );
}

function ReopenGroup({ group }: { group: GroupDetail }) {
  const reopen = useReopenGroup(group.id);

  return (
    <Button disabled={reopen.isPending} onClick={() => reopen.mutate()} variant="outline">
      Rouvrir le groupe
    </Button>
  );
}

function ArchiveGroup({ group }: { group: GroupDetail }) {
  const navigate = useNavigate();
  const archive = useArchiveGroup(group.id);

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive-outline" />}>
        Fermer le groupe
      </AlertDialogTrigger>
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>Fermer « {group.name} » ?</AlertDialogTitle>
          <AlertDialogDescription>
            Les prochaines séances du groupe sont annulées. L’historique reste.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="ghost" />}>Garder le groupe</AlertDialogClose>
          <AlertDialogClose
            onClick={() =>
              archive.mutate(undefined, { onSuccess: () => void navigate({ to: "/groupes" }) })
            }
            render={<Button variant="destructive" />}
          >
            Fermer le groupe
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}

function GroupContent({ group }: { group: GroupDetail }) {
  const school = useSchool();
  const viewer = useViewer();
  const [isEditing, setEditing] = useState(false);
  const [editStep, setEditStep] = useState<GroupStepSlug | undefined>(undefined);
  const addFiles = useAddGroupFiles(group.id);
  const today = todayInParis();
  const upcoming = group.lessons.filter((lesson) => lesson.date >= today);
  const past = group.lessons.filter((lesson) => lesson.date < today).toReversed();

  if (isEditing) {
    return (
      <Section
        action={
          <Button onClick={() => setEditing(false)} size="sm" variant="ghost">
            Annuler
          </Button>
        }
        title="Modifier le groupe"
      >
        <GroupForm
          groupId={group.id}
          initial={{
            name: group.name,
            subjectId: group.subjectId,
            chapterIds: group.chapters.map((chapter) => chapter.id),
            schedules: group.schedules.map(({ dayOfWeek, periodNumber, week, roomId }) => ({
              dayOfWeek,
              periodNumber,
              week,
              roomId,
            })),
            studentIds: group.members
              .filter((member) => member.status !== "declined")
              .map((member) => member.id),
          }}
          initialStudents={group.members.filter((member) => member.status !== "declined")}
          onStepChange={setEditStep}
          step={editStep}
        />
      </Section>
    );
  }

  return (
    <>
      {group.myStatus === "invited" && <Invitation group={group} />}
      <Section title="Groupe">
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <dt className="text-muted-foreground">Matière</dt>
            <dd>{group.subjectName}</dd>
            <dt className="text-muted-foreground">Tuteur</dt>
            <dd>
              <PersonLink id={group.tutorId} name={group.tutorName} />
            </dd>
            <dt className="text-muted-foreground">Quand</dt>
            <dd className="flex flex-col">
              {group.schedules.map((schedule) => (
                <span key={schedule.id}>{describeSchedule(schedule, school.periods)}</span>
              ))}
            </dd>
            {group.chapters.length > 0 && (
              <>
                <dt className="text-muted-foreground">Chapitres</dt>
                <dd>{group.chapters.map((chapter) => chapter.title).join(", ")}</dd>
              </>
            )}
          </dl>
          <ActionRow danger={group.canEdit && !group.archivedAt && <ArchiveGroup group={group} />}>
            {group.conversationId && (group.isMine || group.myStatus === "accepted") && (
              <Button
                render={
                  <Link
                    params={{ conversationId: group.conversationId }}
                    to="/messages/$conversationId"
                  />
                }
              >
                <MessagesSquareIcon aria-hidden="true" />
                Chat du groupe
              </Button>
            )}
            {group.canEdit && !group.archivedAt && (
              <Button onClick={() => setEditing(true)} variant="outline">
                <PencilIcon aria-hidden="true" />
                Modifier
              </Button>
            )}
            {group.canEdit && group.archivedAt && <ReopenGroup group={group} />}
            {!group.archivedAt &&
              (group.myStatus === "accepted" || group.myStatus === "declined") && (
                <Membership group={group} />
              )}
          </ActionRow>
        </div>
      </Section>
      {isTeam(viewer.roles) && <TeamGroupActions group={group} />}
      <Section isFlush title="Élèves">
        {group.members.length === 0 && (
          <p className="px-4 py-3 text-muted-foreground">Aucun élève invité.</p>
        )}
        {group.members.map((member) => (
          <div
            className="flex min-h-11 items-center justify-between gap-2 px-4 py-2"
            key={member.id}
          >
            <span>
              <PersonLink id={member.id} name={member.name} />
              {member.classCode && (
                <span className="text-muted-foreground"> ({member.classCode})</span>
              )}
            </span>
            {(group.isMine || group.myStatus === null) && (
              <Badge variant={member.status === "accepted" ? "success" : "secondary"}>
                {MEMBER_STATUS[member.status]}
              </Badge>
            )}
          </div>
        ))}
      </Section>
      <Section isFlush title="Prochaines séances">
        {upcoming.length === 0 && (
          <p className="px-4 py-3 text-muted-foreground">
            Les séances sont prévues quatre semaines à l’avance, hors vacances.
          </p>
        )}
        {upcoming.map((lesson) => (
          <LessonRow key={lesson.id} lesson={lesson} />
        ))}
      </Section>
      <Section
        action={
          group.canEdit && !group.archivedAt ? (
            <FilePicker
              label="Ajouter"
              onPick={(fileIds) => addFiles.mutate(fileIds)}
              subjectId={group.subjectId}
            />
          ) : undefined
        }
        title="Fichiers"
      >
        {group.files.length === 0 ? (
          <p className="text-muted-foreground">Aucun fichier partagé.</p>
        ) : (
          <div className="flex flex-col divide-y">
            {group.files.map((file) => (
              <FileRow file={file} key={file.id} />
            ))}
          </div>
        )}
      </Section>
      {past.length > 0 && (
        <Section isFlush title="Séances passées">
          {past.map((lesson) => (
            <LessonRow key={lesson.id} lesson={lesson} />
          ))}
        </Section>
      )}
    </>
  );
}

export function GroupPage({ groupId }: { groupId: string }) {
  const group = useQuery(groupQuery(groupId));

  return (
    <Page title={group.data?.name ?? "Groupe"}>
      {group.isPending && <LoadingRows count={5} />}
      {group.isError && <ErrorState error={group.error} onRetry={() => void group.refetch()} />}
      {group.data && <GroupContent group={group.data} />}
    </Page>
  );
}
