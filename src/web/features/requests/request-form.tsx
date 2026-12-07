import { useForm } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { CalendarXIcon } from "lucide-react";
import { useState } from "react";

import { createRequestSchema } from "@/shared/requests";
import { useSchool, useSession, useViewer } from "@/web/features/session";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Label } from "@/web/lib/ui/label";
import { Textarea } from "@/web/lib/ui/textarea";

import { chapterTutorsQuery, openSlotsQuery } from "./request-queries";
import { parseSlotKeys } from "./slot-keys";
import { SlotPicker } from "./slot-picker";
import { useCreateRequest } from "./use-create-request";
import type { NewRequest } from "./use-create-request";

const ANY_TUTOR = "any";

function SlotsField({
  chapterId,
  selected,
  onChange,
}: {
  chapterId: string;
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
}) {
  const slots = useQuery(openSlotsQuery(chapterId));

  if (chapterId === "") {
    return <p className="text-muted-foreground">Choisissez d’abord un chapitre.</p>;
  }

  if (slots.isPending) {
    return <LoadingRows count={3} />;
  }

  if (slots.isError) {
    return <ErrorState error={slots.error} onRetry={() => void slots.refetch()} />;
  }

  return slots.data.length === 0 ? (
    <EmptyState
      description="Aucun tuteur n’est libre sur ce chapitre dans les quatre semaines. Écrivez à l’équipe dans le chat support."
      icon={CalendarXIcon}
      title="Pas de créneau libre"
    />
  ) : (
    <SlotPicker onChange={onChange} selected={selected} slots={slots.data} />
  );
}

/** Subject, chapter, an optional message, then one or more slots, and a tutor if the student wants one. */
export function RequestForm() {
  const viewer = useViewer();
  const school = useSchool();
  const navigate = useNavigate();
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

            form.setFieldValue("targetTutorId", null);

            setSlotKeys(new Set());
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

                  form.setFieldValue("targetTutorId", null);

                  setSlotKeys(new Set());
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
      <form.Field name="message">
        {(field) => (
          <Field>
            <FieldLabel>Message (facultatif)</FieldLabel>
            <Textarea
              maxLength={1000}
              onChange={(event) => field.handleChange(event.target.value)}
              placeholder="Ce qui bloque, l’exercice…"
              value={field.state.value}
            />
          </Field>
        )}
      </form.Field>
      <form.Subscribe selector={(state) => state.values.chapterId}>
        {(chapterId) => (
          <>
            <form.Field name="slots">
              {(field) => {
                const message = field.state.meta.errors[0]?.message;

                return (
                  <div className="flex flex-col gap-2">
                    <Label>Créneaux possibles</Label>
                    <p className="text-muted-foreground text-sm">
                      Cochez-en plusieurs : vous aurez plus de chances.
                    </p>
                    <SlotsField
                      chapterId={chapterId}
                      onChange={(next) => {
                        setSlotKeys(next);

                        field.handleChange(parseSlotKeys(next));
                      }}
                      selected={slotKeys}
                    />
                    {message && <p className="text-destructive-foreground text-sm">{message}</p>}
                  </div>
                );
              }}
            </form.Field>
            <TutorField
              chapterId={chapterId}
              onChange={(tutorId) => form.setFieldValue("targetTutorId", tutorId)}
            />
          </>
        )}
      </form.Subscribe>
      <Button size="lg" type="submit">
        Envoyer la demande
      </Button>
    </form>
  );
}

function TutorField({
  chapterId,
  onChange,
}: {
  chapterId: string;
  onChange: (tutorId: string | null) => void;
}) {
  const { settings } = useSession();
  const tutors = useQuery(chapterTutorsQuery(chapterId));
  const [value, setValue] = useState(ANY_TUTOR);

  if (chapterId === "" || !tutors.data || tutors.data.length === 0) {
    return null;
  }

  return (
    <Field>
      <FieldLabel>Tuteur (facultatif)</FieldLabel>
      <ChoiceSelect
        ariaLabel="Tuteur"
        onChange={(next) => {
          setValue(next);

          onChange(next === ANY_TUTOR ? null : next);
        }}
        options={[
          { value: ANY_TUTOR, label: "N’importe quel tuteur" },
          ...tutors.data.map((tutor) => ({
            value: tutor.id,
            label: tutor.hasMet ? `${tutor.name} · déjà vu` : tutor.name,
          })),
        ]}
        placeholder="N’importe quel tuteur"
        value={value}
      />
      <FieldDescription>
        Le tuteur choisi a la demande pour lui seul pendant {settings.exclusivityHours} h, puis elle
        part à tous.
      </FieldDescription>
    </Field>
  );
}
