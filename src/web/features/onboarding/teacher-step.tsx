import { useForm } from "@tanstack/react-form";

import { teacherProfileSchema } from "@/shared/me";
import { useViewer } from "@/web/features/session";
import { Button } from "@/web/lib/ui/button";
import { CardPanel } from "@/web/lib/ui/card";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { Spinner } from "@/web/lib/ui/spinner";

import { useSaveTeacherProfile } from "./onboarding-mutations";

type TeacherStepProps = { onDone: () => void; onStudent: () => void };

/** The displayed name only: a teacher has no level or class, and the team validates the rest. */
export function TeacherStep({ onDone, onStudent }: TeacherStepProps) {
  const viewer = useViewer();
  const save = useSaveTeacherProfile();

  const form = useForm({
    defaultValues: { name: viewer.name },
    validators: { onChange: teacherProfileSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync(value);

      onDone();
    },
  });

  return (
    <CardPanel>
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
                <FieldLabel>Nom affiché</FieldLabel>
                <Input
                  autoComplete="name"
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="Mme Martin"
                  value={field.state.value}
                />
                {message ? (
                  <FieldError match>{message}</FieldError>
                ) : (
                  <FieldDescription>Tel que les élèves vous appellent.</FieldDescription>
                )}
              </Field>
            );
          }}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button disabled={isSubmitting} size="lg" type="submit">
              {isSubmitting && <Spinner aria-hidden="true" />}
              Continuer
            </Button>
          )}
        </form.Subscribe>
        <Button onClick={onStudent} variant="ghost">
          Je suis élève
        </Button>
      </form>
    </CardPanel>
  );
}
