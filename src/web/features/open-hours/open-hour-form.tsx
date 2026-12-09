import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { z } from "zod";

import { formatClock } from "@/shared/calendar/format-day";
import { dayOfWeek } from "@/shared/calendar/iso-date";
import { openHourSchema } from "@/shared/open-hours";
import { useSchool, useSession } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { formatCountOf } from "@/web/lib/format";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { todayInParis } from "@/web/lib/today";
import { Button } from "@/web/lib/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { Label } from "@/web/lib/ui/label";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/web/lib/ui/number-field";
import { Spinner } from "@/web/lib/ui/spinner";
import { Textarea } from "@/web/lib/ui/textarea";

import { AudienceFields } from "./audience-fields";
import { openHourRoomsQuery } from "./open-hours-queries";

type OpenHourInput = z.infer<typeof openHourSchema>;

const NO_ROOM = "aucune";

const DURATION_OPTIONS = [1, 2, 3].map((count) => ({
  value: String(count),
  label: formatCountOf(count, "heure"),
}));

const WEEKS_OPTIONS = [1, 2, 4, 6, 8, 12].map((weeks) => ({
  value: String(weeks),
  label: weeks === 1 ? "Une seule fois" : `Chaque semaine pendant ${weeks} semaines`,
}));

function RoomField({
  slot,
  value,
  onChange,
}: {
  slot: Pick<OpenHourInput, "date" | "periodNumber" | "periodCount">;
  value: string | null;
  onChange: (roomId: string | null) => void;
}) {
  const rooms = useQuery({ ...openHourRoomsQuery(slot), enabled: slot.periodNumber > 0 });

  return (
    <Field>
      <FieldLabel>Salle</FieldLabel>
      <ChoiceCombobox
        ariaLabel="Salle"
        onChange={(roomId) => onChange(roomId === NO_ROOM ? null : roomId)}
        options={[
          { value: NO_ROOM, label: "Sans salle" },
          ...(rooms.data ?? []).map((room) => ({
            value: room.id,
            label: `${room.name} · ${formatCountOf(Math.max(room.seatsLeft, 0), "place libre", "places libres")}`,
          })),
        ]}
        placeholder="Sans salle"
        value={value ?? NO_ROOM}
      />
      <FieldDescription>
        {slot.periodNumber > 0
          ? "Les salles ouvertes pour vous sur ce créneau."
          : "Choisissez d’abord la date et l’heure."}
      </FieldDescription>
    </Field>
  );
}

/** Subject, slot, room, places, repetition and audience; students then sign up by themselves. */
export function OpenHourForm() {
  const school = useSchool();
  const { features } = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: async (input: OpenHourInput) => call(api.api["open-hours"].$post({ json: input })),
    onSuccess: ({ lessonIds }) => {
      toastSuccess(
        lessonIds.length > 1 ? `${lessonIds.length} séances ouvertes` : "Séance ouverte",
        "Les élèves concernés sont prévenus.",
      );

      void navigate({ to: "/open-hours" });
    },
    onError: (error) => toastError(error),
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["open-hours"] }),
  });

  const defaultValues: OpenHourInput = {
    subjectId: "",
    audience: { levels: [], tracks: [], classIds: [], chapterIds: [] },
    date: todayInParis(),
    periodNumber: 0,
    periodCount: 1,
    roomId: null,
    capacity: 12,
    description: "",
    weeks: 1,
  };

  const form = useForm({
    defaultValues,
    validators: { onSubmit: openHourSchema },
    onSubmit: async ({ value }) => {
      await create.mutateAsync(value);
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
      <form.Field name="subjectId">
        {(field) => {
          const message = field.state.meta.errors[0]?.message;

          return (
            <Field invalid={message !== undefined}>
              <FieldLabel>Matière</FieldLabel>
              <ChoiceCombobox
                ariaLabel="Matière"
                onChange={(subjectId) => {
                  field.handleChange(subjectId);

                  form.setFieldValue("audience", (audience) => ({ ...audience, chapterIds: [] }));
                }}
                options={school.subjects
                  .filter((subject) => subject.active)
                  .map((subject) => ({ value: subject.id, label: subject.name }))}
                placeholder="Choisir une matière"
                value={field.state.value === "" ? null : field.state.value}
              />
              {message && <FieldError match>{message}</FieldError>}
            </Field>
          );
        }}
      </form.Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <form.Field name="date">
          {(field) => (
            <Field>
              <FieldLabel>Date</FieldLabel>
              <Input
                min={todayInParis()}
                onChange={(event) => {
                  field.handleChange(event.target.value);

                  form.setFieldValue("periodNumber", 0);
                }}
                type="date"
                value={field.state.value}
              />
            </Field>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.values.date}>
          {(date) => (
            <form.Field name="periodNumber">
              {(field) => {
                const message = field.state.meta.errors[0]?.message;

                return (
                  <Field invalid={message !== undefined}>
                    <FieldLabel>Heure</FieldLabel>
                    <ChoiceSelect
                      ariaLabel="Heure"
                      onChange={(period) => field.handleChange(Number(period))}
                      options={school.periods
                        .filter((period) => period.dayOfWeek === dayOfWeek(date))
                        .map((period) => ({
                          value: String(period.number),
                          label: `${formatClock(period.startsAt)} – ${formatClock(period.endsAt)}`,
                        }))}
                      placeholder="Choisir"
                      value={field.state.value > 0 ? String(field.state.value) : null}
                    />
                    {message && <FieldError match>{message}</FieldError>}
                  </Field>
                );
              }}
            </form.Field>
          )}
        </form.Subscribe>
        <form.Field name="periodCount">
          {(field) => (
            <Field>
              <FieldLabel>Durée</FieldLabel>
              <ChoiceSelect
                ariaLabel="Durée"
                onChange={(count) => field.handleChange(Number(count))}
                options={DURATION_OPTIONS}
                placeholder="1 heure"
                value={String(field.state.value)}
              />
            </Field>
          )}
        </form.Field>
      </div>
      {features.rooms && (
        <form.Subscribe
          selector={(state) => ({
            date: state.values.date,
            periodNumber: state.values.periodNumber,
            periodCount: state.values.periodCount,
          })}
        >
          {(slot) => (
            <form.Field name="roomId">
              {(field) => (
                <RoomField onChange={field.handleChange} slot={slot} value={field.state.value} />
              )}
            </form.Field>
          )}
        </form.Subscribe>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <form.Field name="capacity">
          {(field) => (
            <NumberField
              max={60}
              min={1}
              onValueChange={(value) => field.handleChange(value ?? 1)}
              value={field.state.value}
            >
              <Label>Places</Label>
              <NumberFieldGroup>
                <NumberFieldDecrement aria-label="Une place de moins" />
                <NumberFieldInput />
                <NumberFieldIncrement aria-label="Une place de plus" />
              </NumberFieldGroup>
            </NumberField>
          )}
        </form.Field>
        <form.Field name="weeks">
          {(field) => (
            <Field>
              <FieldLabel>Répéter</FieldLabel>
              <ChoiceSelect
                ariaLabel="Répéter"
                onChange={(weeks) => field.handleChange(Number(weeks))}
                options={WEEKS_OPTIONS}
                placeholder="Une seule fois"
                value={String(field.state.value)}
              />
              <FieldDescription>Les semaines de vacances sont sautées.</FieldDescription>
            </Field>
          )}
        </form.Field>
      </div>
      <form.Subscribe selector={(state) => state.values.subjectId}>
        {(subjectId) => (
          <form.Field name="audience">
            {(field) => (
              <div className="flex flex-col gap-2">
                <Label>Pour qui</Label>
                <AudienceFields
                  onChange={field.handleChange}
                  subjectId={subjectId}
                  value={field.state.value}
                />
              </div>
            )}
          </form.Field>
        )}
      </form.Subscribe>
      <form.Field name="description">
        {(field) => (
          <Field>
            <FieldLabel>Message aux élèves</FieldLabel>
            <Textarea
              maxLength={300}
              onChange={(event) => field.handleChange(event.target.value)}
              placeholder="Apportez vos exercices sur les fonctions."
              value={field.state.value}
            />
            <FieldDescription>Facultatif.</FieldDescription>
          </Field>
        )}
      </form.Field>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button className="self-start max-sm:self-stretch" disabled={isSubmitting} type="submit">
            {isSubmitting && <Spinner aria-hidden="true" />}
            Ouvrir la séance
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
