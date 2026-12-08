import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { BookXIcon, SendIcon } from "lucide-react";
import { useState } from "react";

import { createRequestSchema } from "@/shared/requests";
import { useSchool, useViewer } from "@/web/features/session";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { EmptyState } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Label } from "@/web/lib/ui/label";
import { Textarea } from "@/web/lib/ui/textarea";

import { openSlotsQuery } from "./request-queries";
import { parseSlotKeys, slotKey } from "./slot-keys";
import { SlotsField } from "./slots-field";
import { TutorField } from "./tutor-field";
import { useCreateRequest } from "./use-create-request";
import type { NewRequest } from "./use-create-request";

/**
 * Subject and chapter, a tutor if the student wants one, then the slots that tutor (or any) is
 * free on, and an optional message. The tutor comes before the slots because it narrows them.
 */
export function RequestForm() {
  const viewer = useViewer();
  const school = useSchool();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const create = useCreateRequest();
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [slotKeys, setSlotKeys] = useState<ReadonlySet<string>>(new Set());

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

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        void form.handleSubmit();
      }}
    >
      <Field>
        <FieldLabel>Matière</FieldLabel>
        <ChoiceSelect
          ariaLabel="Matière"
          onChange={(next) => {
            setSubjectId(next);

            form.setFieldValue("chapterId", "");

            resetChoice();
          }}
          options={subjectOptions}
          placeholder="Choisir une matière"
          value={subjectId}
        />
      </Field>
      <form.Field name="chapterId">
        {(field) => {
          const message = field.state.meta.errors[0]?.message;

          return (
            <Field invalid={message !== undefined}>
              <FieldLabel>Chapitre</FieldLabel>
              <ChoiceSelect
                ariaLabel="Chapitre"
                isDisabled={subjectId === null}
                onChange={(chapterId) => {
                  field.handleChange(chapterId);

                  resetChoice();
                }}
                options={myChapters
                  .filter((chapter) => chapter.subjectId === subjectId)
                  .map((chapter) => ({ value: chapter.id, label: chapter.title }))}
                placeholder={
                  subjectId === null ? "Choisissez d’abord une matière" : "Choisir un chapitre"
                }
                value={field.state.value === "" ? null : field.state.value}
              />
              {message && <FieldError match>{message}</FieldError>}
            </Field>
          );
        }}
      </form.Field>
      <form.Subscribe
        selector={(state) => ({
          chapterId: state.values.chapterId,
          tutorId: state.values.targetTutorId,
        })}
      >
        {({ chapterId, tutorId }) => (
          <>
            <TutorField chapterId={chapterId} onChange={chooseTutor} value={tutorId} />
            <form.Field name="slots">
              {(field) => {
                const message = field.state.meta.errors[0]?.message;

                return (
                  <div className="flex flex-col gap-2">
                    <Label render={<p />}>Créneaux possibles</Label>
                    <p className="text-muted-foreground text-sm">
                      Cochez-en plusieurs : un tuteur acceptera plus vite.
                    </p>
                    <SlotsField
                      chapterId={chapterId}
                      onChange={selectSlots}
                      selected={slotKeys}
                      tutorId={tutorId}
                    />
                    {message && (
                      <p className="text-destructive-foreground text-sm" role="alert">
                        {message}
                      </p>
                    )}
                  </div>
                );
              }}
            </form.Field>
          </>
        )}
      </form.Subscribe>
      <form.Field name="message">
        {(field) => (
          <Field>
            <FieldLabel>Message (facultatif)</FieldLabel>
            <Textarea
              maxLength={1000}
              onChange={(event) => field.handleChange(event.target.value)}
              placeholder="Ce qui bloque, l’exercice, la date du contrôle…"
              value={field.state.value}
            />
            <FieldDescription>Le tuteur le lit avant d’accepter.</FieldDescription>
          </Field>
        )}
      </form.Field>
      <Button size="lg" type="submit">
        <SendIcon aria-hidden="true" />
        {slotKeys.size > 1
          ? `Envoyer la demande · ${slotKeys.size} créneaux`
          : "Envoyer la demande"}
      </Button>
    </form>
  );
}
