import { useForm, useStore } from "@tanstack/react-form";
import { useState } from "react";

import { LEVEL_LABELS } from "@/shared/levels";
import { groupSchema } from "@/shared/groups";
import { useSchool, useSession, useViewer } from "@/web/features/session";
import { tutoredLevels } from "@/web/features/tutor-offer";
import { formatCountOf } from "@/web/lib/format";
import { ArrowRightIcon, SendIcon } from "@/web/lib/icons";
import { StepFrame } from "@/web/lib/screen/step-frame";
import { Button } from "@/web/lib/ui/button";
import { Spinner } from "@/web/lib/ui/spinner";

import type { GroupStepSlug } from "../new-group-search";
import { describeSchedule } from "../week-rule-labels";
import { GROUP_STEPS, GROUP_STEP_COPY } from "./group-steps";
import type { GroupStepKey } from "./group-steps";
import { ReviewStep } from "./review-step";
import { ScheduleStep } from "./schedule-step";
import { StudentsStep } from "./students-step";
import type { GroupStudent } from "./students-step";
import { TopicStep } from "./topic-step";
import { useSaveGroup } from "./use-save-group";
import type { GroupInput } from "./use-save-group";

type GroupFormProps = {
  /** The group being edited; none for a new one. */
  groupId?: string;
  initial?: GroupInput;
  initialStudents?: ReadonlyArray<GroupStudent>;
  step: GroupStepSlug | undefined;
  onStepChange: (step: GroupStepSlug) => void;
};

/**
 * The students first, since their levels decide the chapters; then the subject and chapters,
 * the weekly periods the tutor is free on, and a read-back with the name. One step at a time,
 * like a help request. Editing opens on the read-back, every step a tap away in the step list.
 */
export function GroupForm({
  groupId,
  initial,
  initialStudents = [],
  step: stepSlug,
  onStepChange,
}: GroupFormProps) {
  const school = useSchool();
  const viewer = useViewer();
  const { features } = useSession();
  const save = useSaveGroup(groupId ?? null);
  const [students, setStudents] = useState<Array<GroupStudent>>(() => [...initialStudents]);
  const [stepError, setStepError] = useState<string | null>(null);

  const defaultValues: GroupInput = initial ?? {
    name: "",
    subjectId: "",
    chapterIds: [],
    schedules: [],
    studentIds: [],
  };

  const form = useForm({
    defaultValues,
    validators: { onSubmit: groupSchema },
    onSubmit: ({ value }) =>
      save.mutate({ ...value, studentIds: students.map((student) => student.id) }),
  });

  const values = useStore(form.store, (state) => state.values);

  // The levels the tutor helps; narrowed to the invited students' levels once they are known.
  const helped = tutoredLevels(viewer.level, features).map((option) => option.value);

  const studentLevels = helped.filter((level) =>
    students.some((student) => student.level === level),
  );

  const levels = studentLevels.length > 0 ? studentLevels : helped;

  // Each step checks only its own answer, so the error shows where it can be fixed.
  function stepProblem(step: GroupStepKey) {
    if (step === "topic" && values.subjectId === "") {
      return "Choisissez une matière.";
    }

    if (step === "schedule" && values.schedules.length === 0) {
      return "Choisissez au moins un créneau.";
    }

    return null;
  }

  const steps = GROUP_STEPS;
  const isEditing = groupId !== undefined;
  const fallback = isEditing ? steps.length - 1 : 0;
  const asked = steps.findIndex((key) => GROUP_STEP_COPY[key].slug === stepSlug);
  const wanted = asked === -1 ? fallback : asked;
  // A step opens only once the ones before it are answered: after a reload, or a shared link.
  const blocking = steps.findIndex((key, index) => index < wanted && stepProblem(key) !== null);
  const stepIndex = blocking === -1 ? wanted : blocking;
  const step = steps[stepIndex] ?? "students";
  const isLast = stepIndex === steps.length - 1;
  const copy = GROUP_STEP_COPY[step];

  // The slide follows the move, whether it came from a button or the phone's back gesture.
  const [shown, setShown] = useState<{ index: number; direction: 1 | -1 }>({
    index: stepIndex,
    direction: 1,
  });

  if (shown.index !== stepIndex) {
    setShown({ index: stepIndex, direction: stepIndex > shown.index ? 1 : -1 });
  }

  const subject = school.subjects.find((candidate) => candidate.id === values.subjectId);

  function goTo(index: number) {
    const next = steps[index];

    setStepError(null);

    if (!next) {
      return;
    }

    // The name is asked last: it starts from the subject and the students' levels.
    if (next === "review" && values.name.trim() === "" && subject) {
      form.setFieldValue(
        "name",
        [subject.name, ...studentLevels.map((level) => LEVEL_LABELS[level])].join(" · "),
      );
    }

    onStepChange(GROUP_STEP_COPY[next].slug);
  }

  const chapterTitles = school.chapters
    .filter((chapter) => values.chapterIds.includes(chapter.id))
    .map((chapter) => chapter.title);

  const summary = [
    {
      label: "Élèves",
      value:
        students.length === 0
          ? "Aucun pour l’instant"
          : students.map((student) => student.name).join(", "),
    },
    {
      label: "Sujet",
      value: [subject?.name ?? "", ...chapterTitles].filter((part) => part !== "").join(" · "),
    },
    {
      label: "Créneaux",
      value: values.schedules
        .map((schedule) => describeSchedule(schedule, school.periods))
        .join(" ; "),
    },
  ];

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        // Enter on any step moves on; only the last one saves.
        if (!isLast) {
          const problem = stepProblem(step);

          if (problem) {
            setStepError(problem);
          } else {
            goTo(stepIndex + 1);
          }

          return;
        }

        void form.handleSubmit();
      }}
    >
      <StepFrame
        current={stepIndex}
        description={copy.description}
        direction={shown.direction}
        next={
          isLast ? (
            <Button disabled={save.isPending} type="submit">
              {save.isPending ? <Spinner aria-hidden="true" /> : <SendIcon aria-hidden="true" />}
              {isEditing
                ? "Enregistrer le groupe"
                : students.length > 0
                  ? `Créer et inviter ${formatCountOf(students.length, "élève")}`
                  : "Créer le groupe"}
            </Button>
          ) : (
            <Button type="submit">
              Suivant
              <ArrowRightIcon aria-hidden="true" />
            </Button>
          )
        }
        onBack={() => goTo(stepIndex - 1)}
        onStepSelect={goTo}
        steps={steps.map((key) => ({ key, label: GROUP_STEP_COPY[key].label }))}
        title={copy.title}
      >
        {step === "students" && (
          <StudentsStep
            onChange={(next) => {
              setStudents(next);

              form.setFieldValue(
                "studentIds",
                next.map((student) => student.id),
              );
            }}
            students={students}
          />
        )}
        {step === "topic" && (
          <TopicStep
            chapterIds={values.chapterIds}
            error={stepError}
            levels={levels}
            onChaptersChange={(chapterIds) => form.setFieldValue("chapterIds", chapterIds)}
            onSubjectChange={(subjectId) => {
              form.setFieldValue("subjectId", subjectId);

              form.setFieldValue("chapterIds", []);

              setStepError(null);
            }}
            subjectId={values.subjectId}
          />
        )}
        {step === "schedule" && (
          <ScheduleStep
            error={stepError}
            groupId={groupId ?? null}
            onChange={(schedules) => {
              form.setFieldValue("schedules", schedules);

              setStepError(null);
            }}
            schedules={values.schedules}
          />
        )}
        {step === "review" && (
          <form.Field name="name">
            {(field) => (
              <ReviewStep
                error={field.state.meta.errors[0]?.message}
                name={field.state.value}
                onNameChange={field.handleChange}
                summary={summary}
              />
            )}
          </form.Field>
        )}
      </StepFrame>
    </form>
  );
}
