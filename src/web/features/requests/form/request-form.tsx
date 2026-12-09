import { useForm, useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRightIcon, BookXIcon, SendIcon } from "@/web/lib/icons";
import { useEffect, useState } from "react";

import { createRequestSchema } from "@/shared/requests";
import type { RequestKind } from "@/shared/requests";
import { useSchool, useViewer } from "@/web/features/session";
import { EmptyState } from "@/web/lib/screen/status-views";
import { todayInParis } from "@/web/lib/today";
import { Button } from "@/web/lib/ui/button";

import type { StepSlug } from "../ask-help-search";
import { KindChoice } from "./kind-choice";
import { MessageStep } from "./message-step";
import { clearRequestDraft, loadRequestDraft, saveRequestDraft } from "./request-draft";
import { openSlotsQuery } from "../request-queries";
import { parseSlotKeys, slotKey } from "@/web/lib/controls/slot-keys";
import { RequestFilesField } from "./request-files-field";
import { SlotsField } from "./slots-field";
import { STEPS, STEP_COPY } from "./request-steps";
import type { StepKey } from "./request-steps";
import { StepFrame } from "@/web/lib/screen/step-frame";
import { SubjectStep } from "./subject-step";
import { useCreateRequest } from "./use-create-request";
import type { NewRequest } from "./use-create-request";

/**
 * A lesson or a chat question first, since it decides the rest, one step at a time. Then
 * subject, chapter and a tutor if the student wants one; for a lesson the slots that tutor (or
 * any) is free on, for a question the question itself. The tutor comes before the slots
 * because it narrows them. The step lives in the URL and the answers in a draft, so the back
 * gesture and a reload lose nothing.
 */
export function RequestForm({
  step: stepSlug,
  onStepChange,
}: {
  step: StepSlug | undefined;
  onStepChange: (step: StepSlug) => void;
}) {
  const viewer = useViewer();
  const school = useSchool();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const create = useCreateRequest();

  const [draft] = useState(() =>
    loadRequestDraft(
      viewer.id,
      todayInParis(),
      new Set(school.chapters.filter((chapter) => chapter.active).map((chapter) => chapter.id)),
    ),
  );

  const [subjectId, setSubjectId] = useState(
    () => school.chapters.find((chapter) => chapter.id === draft?.chapterId)?.subjectId ?? null,
  );

  const [slotKeys, setSlotKeys] = useState<ReadonlySet<string>>(
    () => new Set(draft?.slots.map(slotKey)),
  );

  const [stepError, setStepError] = useState<string | null>(null);

  const myChapters = school.chapters.filter(
    (chapter) =>
      chapter.active &&
      chapter.level === viewer.level &&
      (chapter.track === null || chapter.track === viewer.track),
  );

  const subjectOptions = school.subjects
    .filter(
      (subject) => subject.active && myChapters.some((chapter) => chapter.subjectId === subject.id),
    )
    .map((subject) => ({ value: subject.id, label: subject.name }));

  const defaultValues: NewRequest = draft ?? {
    kind: "lesson",
    chapterId: "",
    message: "",
    targetTutorId: null,
    slots: [],
    fileIds: [],
  };

  const form = useForm({
    defaultValues,
    validators: { onSubmit: createRequestSchema },
    onSubmit: ({ value }) => {
      create.mutate(value);

      clearRequestDraft(viewer.id);

      void navigate({ to: "/accueil" });
    },
  });

  const values = useStore(form.store, (state) => state.values);

  useEffect(() => {
    saveRequestDraft(viewer.id, values);
  }, [viewer.id, values]);

  function selectSlots(next: ReadonlySet<string>) {
    setSlotKeys(next);

    form.setFieldValue("slots", parseSlotKeys(next));
  }

  function resetChoice() {
    form.setFieldValue("targetTutorId", null);

    selectSlots(new Set());
  }

  // Slots the newly chosen tutor is not free on would go to nobody: they are unticked.
  function chooseTutor(tutorId: string | null) {
    form.setFieldValue("targetTutorId", tutorId);

    if (tutorId === null) {
      return;
    }

    const slots = queryClient.getQueryData(
      openSlotsQuery(form.getFieldValue("chapterId")).queryKey,
    );

    const free = new Set(
      slots?.filter((slot) => slot.tutorIds.includes(tutorId)).map(slotKey) ?? [],
    );

    selectSlots(new Set([...slotKeys].filter((key) => free.has(key))));
  }

  // Each step checks only its own answer, so the error shows where it can be fixed.
  function stepProblem(step: StepKey) {
    if (step === "subject" && form.getFieldValue("chapterId") === "") {
      return "Choisissez un chapitre.";
    }

    if (step === "slots" && slotKeys.size === 0) {
      return "Choisissez au moins un créneau.";
    }

    return null;
  }

  const { kind, chapterId, targetTutorId: tutorId } = values;
  const steps = STEPS[kind];

  const wanted = Math.max(
    0,
    steps.findIndex((key) => STEP_COPY[key].slug === stepSlug),
  );

  // A step opens only once the ones before it are answered: after a lost draft, or a shared link.
  const blocking = steps.findIndex((key, index) => index < wanted && stepProblem(key) !== null);
  const stepIndex = blocking === -1 ? wanted : blocking;
  const step = steps[stepIndex] ?? "kind";
  const isLast = stepIndex === steps.length - 1;
  const copy = STEP_COPY[step];
  const chapter = myChapters.find((candidate) => candidate.id === chapterId);

  // The slide follows the move, whether it came from a button or the phone's back gesture.
  const [shown, setShown] = useState<{ index: number; direction: 1 | -1 }>({
    index: stepIndex,
    direction: 1,
  });

  if (shown.index !== stepIndex) {
    setShown({ index: stepIndex, direction: stepIndex > shown.index ? 1 : -1 });
  }

  if (subjectOptions.length === 0) {
    return (
      <EmptyState
        action={<Button render={<Link to="/messages" />}>Écrire à l’équipe</Button>}
        description="Aucun chapitre n’est ouvert pour votre classe pour l’instant. L’équipe peut en ajouter."
        icon={BookXIcon}
        title="Pas encore de chapitre"
      />
    );
  }

  function goTo(index: number) {
    const next = steps[index];

    setStepError(null);

    if (next) {
      onStepChange(STEP_COPY[next].slug);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        // Enter on any step moves on; only the last one sends.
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
            <Button type="submit">
              <SendIcon aria-hidden="true" />
              {kind === "chat"
                ? "Envoyer la question"
                : slotKeys.size > 1
                  ? `Envoyer · ${slotKeys.size} créneaux`
                  : "Envoyer la demande"}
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
        steps={steps.map((key) => ({ key, label: STEP_COPY[key].label }))}
        title={copy.title}
      >
        {step === "kind" && (
          <KindChoice
            onChange={(next: RequestKind) => form.setFieldValue("kind", next)}
            value={kind}
          />
        )}
        {step === "subject" && (
          <SubjectStep
            chapterId={chapterId}
            chapters={myChapters}
            error={stepError}
            onChapterChange={(next) => {
              form.setFieldValue("chapterId", next);

              setStepError(null);

              resetChoice();
            }}
            onSubjectChange={(next) => {
              setSubjectId(next);

              form.setFieldValue("chapterId", "");

              resetChoice();
            }}
            onTutorChange={chooseTutor}
            subjectId={subjectId}
            subjects={subjectOptions}
            tutorId={tutorId}
          />
        )}
        {step === "slots" && (
          <div className="flex flex-col gap-2">
            <SlotsField
              chapterId={chapterId}
              onChange={(next) => {
                selectSlots(next);

                setStepError(null);
              }}
              selected={slotKeys}
              tutorId={tutorId}
            />
            {stepError && (
              <p className="text-destructive-foreground text-sm" role="alert">
                {stepError}
              </p>
            )}
          </div>
        )}
        {(step === "message" || step === "question") && (
          <form.Field name="message">
            {(field) => (
              <MessageStep
                attachments={
                  <form.Field name="fileIds">
                    {(files) => (
                      <RequestFilesField
                        error={files.state.meta.errors[0]?.message}
                        fileIds={files.state.value ?? []}
                        onChange={files.handleChange}
                        subjectId={subjectId}
                      />
                    )}
                  </form.Field>
                }
                error={field.state.meta.errors[0]?.message}
                kind={kind}
                onBlur={field.handleBlur}
                onChange={field.handleChange}
                summary={
                  step === "message" && chapter
                    ? { chapterTitle: chapter.title, slotCount: slotKeys.size }
                    : null
                }
                value={field.state.value}
              />
            )}
          </form.Field>
        )}
      </StepFrame>
    </form>
  );
}
