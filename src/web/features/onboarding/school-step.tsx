import { useForm } from "@tanstack/react-form";

import { LEVEL_LABELS, TRACK_LABELS, hasTrack } from "@/shared/levels";
import { schoolProfileSchema } from "@/shared/me";
import { useSchool, useSession, useViewer } from "@/web/features/session";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { Segmented } from "@/web/lib/controls/segmented";
import { Button } from "@/web/lib/ui/button";
import { CardPanel } from "@/web/lib/ui/card";
import { Field, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { Label } from "@/web/lib/ui/label";
import { Spinner } from "@/web/lib/ui/spinner";
import { Switch } from "@/web/lib/ui/switch";

import { useSaveSchoolProfile } from "./onboarding-mutations";
import type { SchoolProfile } from "./onboarding-mutations";

const LEVEL_OPTIONS = (["2nde", "1re", "tle"] as const).map((value) => ({
  value,
  label: LEVEL_LABELS[value],
}));

const TRACK_OPTIONS = (["generale", "stmg"] as const).map((value) => ({
  value,
  label: TRACK_LABELS[value],
}));

type SchoolStepProps = { onDone: () => void; onTeacher: () => void };

/** Level, voie, class and displayed name; terminales can offer to tutor. */
export function SchoolStep({ onDone, onTeacher }: SchoolStepProps) {
  const viewer = useViewer();
  const { features } = useSession();
  const school = useSchool();
  const save = useSaveSchoolProfile();

  const defaultValues: SchoolProfile = {
    level: viewer.level === "alumni" || viewer.level === null ? "2nde" : viewer.level,
    track: viewer.track ?? "generale",
    classId: viewer.classId ?? "",
    name: viewer.name,
    wantsToTutor: viewer.tutorStatus !== "none",
  };

  const form = useForm({
    defaultValues,
    validators: { onChange: schoolProfileSchema },
    onSubmit: async ({ value }) => {
      const schoolClass = school.classes.find((candidate) => candidate.id === value.classId);

      await save.mutateAsync({
        ...value,
        track: hasTrack(value.level) ? (schoolClass?.track ?? value.track) : null,
      });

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
        <form.Field name="level">
          {(field) => (
            <div className="flex flex-col gap-2">
              <Label>Niveau</Label>
              <Segmented
                label="Niveau"
                onChange={(level) => {
                  field.handleChange(level);

                  form.setFieldValue("classId", "");
                }}
                options={LEVEL_OPTIONS}
                value={field.state.value}
              />
            </div>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.values.level}>
          {(level) =>
            hasTrack(level) && (
              <form.Field name="track">
                {(field) => (
                  <div className="flex flex-col gap-2">
                    <Label>Voie</Label>
                    <Segmented
                      label="Voie"
                      onChange={(track) => {
                        field.handleChange(track);

                        form.setFieldValue("classId", "");
                      }}
                      options={TRACK_OPTIONS}
                      value={field.state.value ?? "generale"}
                    />
                  </div>
                )}
              </form.Field>
            )
          }
        </form.Subscribe>
        <form.Subscribe
          selector={(state) => ({ level: state.values.level, track: state.values.track })}
        >
          {({ level, track }) => (
            <form.Field name="classId">
              {(field) => {
                const message = field.state.meta.isTouched
                  ? field.state.meta.errors[0]?.message
                  : undefined;

                const options = school.classes
                  .filter(
                    (schoolClass) =>
                      schoolClass.level === level &&
                      schoolClass.active &&
                      // A class with no voie is mixed: it fits both.
                      (!hasTrack(level) ||
                        schoolClass.track === null ||
                        schoolClass.track === track),
                  )
                  .map((schoolClass) => ({ value: schoolClass.id, label: schoolClass.name }));

                return (
                  <Field invalid={message !== undefined}>
                    <FieldLabel>Classe</FieldLabel>
                    <ChoiceCombobox
                      ariaLabel="Classe"
                      onChange={(classId) => {
                        field.handleChange(classId);

                        field.handleBlur();
                      }}
                      options={options}
                      placeholder="Choisir ma classe"
                      value={field.state.value === "" ? null : field.state.value}
                    />
                    {message && <FieldError match>{message}</FieldError>}
                  </Field>
                );
              }}
            </form.Field>
          )}
        </form.Subscribe>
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
        <form.Subscribe selector={(state) => state.values.level}>
          {(level) =>
            (level === "tle" || (level === "1re" && features.firstYearTutors)) && (
              <form.Field name="wantsToTutor">
                {(field) => (
                  <div className="flex flex-col gap-2">
                    <Label className="flex items-center justify-between gap-4 rounded-xl border p-4">
                      <span className="flex flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                          <span className="font-medium">Je veux être tuteur</span>
                          <span className="flex items-center gap-1 font-normal text-muted-foreground text-xs">
                            Valorisé sur
                            {/* Dark blue on transparent: it needs a light chip in dark mode. The image is padded on top so the wordmark sits on the text's centre line. */}
                            <img
                              alt="Parcoursup"
                              className="h-3.5 w-auto bg-white px-1"
                              height={14}
                              src="/parcoursup.png"
                              width={79}
                            />
                          </span>
                        </span>
                        <span className="font-normal text-muted-foreground text-sm">
                          Aider des élèves sur les chapitres que vous maîtrisez.
                        </span>
                      </span>
                      <Switch checked={field.state.value} onCheckedChange={field.handleChange} />
                    </Label>
                  </div>
                )}
              </form.Field>
            )
          }
        </form.Subscribe>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button disabled={isSubmitting} size="lg" type="submit">
              {isSubmitting && <Spinner aria-hidden="true" />}
              Continuer
            </Button>
          )}
        </form.Subscribe>
        <Button onClick={onTeacher} variant="ghost">
          Je suis prof
        </Button>
      </form>
    </CardPanel>
  );
}
