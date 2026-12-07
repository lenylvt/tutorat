import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { z } from "zod";

import { profileSchema } from "@/shared/me";
import { sessionQuery, useSchool, useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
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

type Profile = z.infer<typeof profileSchema>;

export function ProfileForm() {
  const viewer = useViewer();
  const school = useSchool();
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: async (profile: Profile) => call(api.api.me.profile.$patch({ json: profile })),
    onSuccess: () => toastSuccess("Profil enregistré"),
    onError: (error) => toastError(error),
    onSettled: async () => queryClient.invalidateQueries(sessionQuery),
  });

  const defaultValues: Profile = {
    name: viewer.name,
    personalEmail: viewer.personalEmail ?? "",
    classId: viewer.classId ?? "",
    maxStudents: viewer.maxStudents,
  };

  const form = useForm({
    defaultValues,
    validators: { onChange: profileSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync(value);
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
      <form.Field name="name">
        {(field) => {
          const message = field.state.meta.isTouched
            ? field.state.meta.errors[0]?.message
            : undefined;

          return (
            <Field invalid={message !== undefined}>
              <FieldLabel>Prénom et nom</FieldLabel>
              <Input
                autoComplete="name"
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                value={field.state.value}
              />
              {message && <FieldError match>{message}</FieldError>}
            </Field>
          );
        }}
      </form.Field>
      <form.Field name="personalEmail">
        {(field) => {
          const message = field.state.meta.isTouched
            ? field.state.meta.errors[0]?.message
            : undefined;

          return (
            <Field invalid={message !== undefined}>
              <FieldLabel>E-mail personnel (facultatif)</FieldLabel>
              <Input
                autoComplete="email"
                inputMode="email"
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                type="email"
                value={field.state.value}
              />
              {message ? (
                <FieldError match>{message}</FieldError>
              ) : (
                <FieldDescription>Seulement pour les notifications.</FieldDescription>
              )}
            </Field>
          );
        }}
      </form.Field>
      {viewer.classId && (
        <form.Field name="classId">
          {(field) => (
            <Field>
              <FieldLabel>Classe</FieldLabel>
              <ChoiceSelect
                ariaLabel="Classe"
                onChange={field.handleChange}
                options={school.classes
                  .filter((schoolClass) => schoolClass.level === viewer.level && schoolClass.active)
                  .map((schoolClass) => ({ value: schoolClass.id, label: schoolClass.name }))}
                placeholder="Choisir ma classe"
                value={field.state.value}
              />
            </Field>
          )}
        </form.Field>
      )}
      {viewer.roles.includes("tutor") && (
        <form.Field name="maxStudents">
          {(field) => (
            <NumberField
              max={12}
              min={1}
              onValueChange={(value) => field.handleChange(value ?? 3)}
              value={field.state.value}
            >
              <Label>Élèves au plus par séance</Label>
              <NumberFieldGroup>
                <NumberFieldDecrement aria-label="Un élève de moins" />
                <NumberFieldInput />
                <NumberFieldIncrement aria-label="Un élève de plus" />
              </NumberFieldGroup>
            </NumberField>
          )}
        </form.Field>
      )}
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button disabled={isSubmitting} type="submit">
            {isSubmitting && <Spinner aria-hidden="true" />}
            Enregistrer le profil
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
