import { useState } from "react";

import { ActForButton } from "@/web/features/act-for";
import { EditOpenHourDialog } from "@/web/features/open-hours";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { RotateCcwIcon, UserIcon, XIcon } from "@/web/lib/icons";
import { Section } from "@/web/lib/screen/section";
import { toastSuccess, toastUndo } from "@/web/lib/toast-error";
import { todayInParis } from "@/web/lib/today";
import { Button } from "@/web/lib/ui/button";
import { Spinner } from "@/web/lib/ui/spinner";

import { BookingWarnings } from "./booking-warnings";
import { EditLessonDialog } from "./edit-lesson-dialog";
import { PersonField } from "./person-field";
import type { PickedPerson } from "./picked-person";
import type { TeamLesson } from "./team-lesson";
import { useTeamChange } from "./use-team-change";

function useSeat(lessonId: string) {
  return useTeamChange([["lessons", lessonId]], async (studentId: string) =>
    call(
      api.api.team.lessons[":id"].students.$post({ param: { id: lessonId }, json: { studentId } }),
    ),
  );
}

function StudentRows({ lesson }: { lesson: TeamLesson }) {
  const seat = useSeat(lesson.id);

  const remove = useTeamChange(
    [["lessons", lesson.id]],
    async (student: { id: string; name: string }) =>
      call(
        api.api.team.lessons[":id"].students[":studentId"].cancel.$post({
          param: { id: lesson.id, studentId: student.id },
          json: { note: "" },
        }),
      ),
    (_result, student) =>
      toastUndo(`${student.name} est retiré de la séance`, () => seat.mutate(student.id)),
  );

  const seated = lesson.students.filter((student) => !student.isCancelled);
  const [newcomer, setNewcomer] = useState<PickedPerson | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <PersonField
        label="Ajouter un élève"
        onChange={setNewcomer}
        role="student"
        value={newcomer}
      />
      {newcomer && (
        <>
          <BookingWarnings
            booking={{
              tutorId: lesson.tutor.id,
              studentIds: [newcomer.id],
              date: lesson.date,
              periodNumber: lesson.periodNumber,
              periodCount: lesson.periodCount,
              roomId: lesson.roomId,
              lessonId: lesson.id,
              requestId: null,
            }}
          />
          <Button
            className="self-start max-sm:self-stretch"
            disabled={seat.isPending}
            onClick={() =>
              seat.mutate(newcomer.id, {
                onSuccess: () => {
                  toastSuccess(`${newcomer.name} est ajouté`, "Il est prévenu.");

                  setNewcomer(null);
                },
              })
            }
          >
            {seat.isPending && <Spinner aria-hidden="true" />}
            Ajouter {newcomer.name}
          </Button>
        </>
      )}
      {seated.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {seated.map((student) => (
            <li
              className="flex min-h-11 items-center justify-between gap-2 ps-3 pe-1"
              key={student.id}
            >
              <span className="truncate">{student.name}</span>
              <span className="flex shrink-0 gap-1">
                <ActForButton person={{ ...student, roles: ["student"] }} />
                <Button
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(student)}
                  size="sm"
                  variant="ghost"
                >
                  <XIcon aria-hidden="true" />
                  Retirer
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Everything the team does to a lesson besides what its tutor and students can: change it, seat
 * or remove a student, bring it back after a mistaken cancellation, act for one of its people.
 */
export function TeamLessonActions({ lesson }: { lesson: TeamLesson }) {
  // The page's day of opening is enough to tell a past lesson.
  const [today] = useState(todayInParis);
  const isPast = lesson.date < today;

  const restore = useTeamChange(
    [["lessons", lesson.id]],
    async () => call(api.api.team.lessons[":id"].restore.$post({ param: { id: lesson.id } })),
    () => toastSuccess("Séance rétablie", "Le tuteur et les élèves sont prévenus."),
  );

  if (lesson.team === null) {
    return null;
  }

  return (
    <Section title="Gestion par l’équipe">
      <div className="flex flex-col gap-4">
        {lesson.status === "cancelled" && !isPast && (
          <Button
            className="self-start max-sm:self-stretch"
            disabled={restore.isPending}
            onClick={() => restore.mutate(undefined)}
          >
            <RotateCcwIcon aria-hidden="true" />
            Rétablir la séance
          </Button>
        )}
        {lesson.status === "scheduled" && (
          <>
            <div className="flex flex-wrap gap-2 max-sm:*:flex-1">
              <EditLessonDialog lesson={lesson} />
              {lesson.openHour && lesson.team.openHourAudience && (
                <EditOpenHourDialog
                  audience={lesson.team.openHourAudience}
                  lessonId={lesson.id}
                  openHour={lesson.openHour}
                  subjectId={lesson.subjectId}
                />
              )}
              <ActForButton person={{ ...lesson.tutor, roles: ["tutor"] }} />
            </div>
            <StudentRows lesson={lesson} />
          </>
        )}
        {lesson.status === "cancelled" && isPast && (
          <p className="flex items-center gap-2 text-muted-foreground">
            <UserIcon aria-hidden="true" className="size-4" />
            Séance annulée et passée : rien à changer.
          </p>
        )}
      </div>
    </Section>
  );
}
