import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRightIcon, BookXIcon, SendIcon } from "lucide-react";
import { useState } from "react";

import { createRequestSchema } from "@/shared/requests";
import type { RequestKind } from "@/shared/requests";
import { useSchool, useViewer } from "@/web/features/session";
import { EmptyState } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";
import { Field, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Textarea } from "@/web/lib/ui/textarea";

import { KindChoice } from "./kind-choice";
import { openSlotsQuery } from "./request-queries";
import { parseSlotKeys, slotKey } from "./slot-keys";
import { SlotsField } from "./slots-field";
import { STEPS, STEP_COPY } from "./request-steps";
import type { StepKey } from "./request-steps";
import { StepFrame } from "./step-frame";
import { SubjectStep } from "./subject-step";
import { useCreateRequest } from "./use-create-request";
import type { NewRequest } from "./use-create-request";

/**
 * A lesson or a chat question first, since it decides the rest, one step at a time. Then
 * subject, chapter and a tutor if the student wants one; for a lesson the slots that tutor (or
 * any) is free on, for a question the question itself. The tutor comes before the slots
 * because it narrows them.
 */
export function RequestForm() {
  const viewer = useViewer();
  const school = useSchool();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const create = useCreateRequest();
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [slotKeys, setSlotKeys] = useState<ReadonlySet<string>>(new Set());
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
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

  const defaultValues: NewRequest = {
    kind: "lesson",
    chapterId: "",
    message: "",
    targetTutorId: null,
    slots: [],
  };

  const form = useForm({
    defaultValues,
    validators: { onSubmit: createRequestSchema },
    onSubmit: ({ value }) => {
      create.mutate(value);

      void navigate({ to: "/accueil" });
    },
  });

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
    setDirection(index > stepIndex ? 1 : -1);

    setStepError(null);

    setStepIndex(index);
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

  return (
    <form.Subscribe
      selector={(state) => ({
        kind: state.values.kind,
        chapterId: state.values.chapterId,
        tutorId: state.values.targetTutorId,
      })}
    >
      {({ kind, chapterId, tutorId }) => {
        const steps = STEPS[kind];
        const step = steps[stepIndex] ?? "kind";
        const isLast = stepIndex === steps.length - 1;
        const copy = STEP_COPY[step];
        const chapter = myChapters.find((candidate) => candidate.id === chapterId);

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
              direction={direction}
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
                <div className="flex flex-col gap-5">
                  {step === "message" && chapter && (
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl bg-muted px-4 py-3">
                      <dt className="text-muted-foreground">Chapitre</dt>
                      <dd>{chapter.title}</dd>
                      <dt className="text-muted-foreground">Créneaux</dt>
                      <dd className="tabular-nums">{slotKeys.size}</dd>
                    </dl>
                  )}
                  <form.Field name="message">
                    {(field) => {
                      const message = field.state.meta.errors[0]?.message;

                      return (
                        <Field invalid={message !== undefined}>
                          <FieldLabel>
                            {kind === "chat" ? "Votre question" : "Message (facultatif)"}
                          </FieldLabel>
                          <Textarea
                            maxLength={1000}
                            onBlur={field.handleBlur}
                            onChange={(event) => field.handleChange(event.target.value)}
                            placeholder={
                              kind === "chat"
                                ? "Par exemple : je ne comprends pas pourquoi on dérive le produit comme ça, exercice 12 page 84."
                                : "Ce qui bloque, l’exercice, la date du contrôle…"
                            }
                            rows={kind === "chat" ? 5 : 3}
                            value={field.state.value}
                          />
                          {message && <FieldError match>{message}</FieldError>}
                        </Field>
                      );
                    }}
                  </form.Field>
                </div>
              )}
            </StepFrame>
          </form>
        );
      }}
    </form.Subscribe>
  );
}
