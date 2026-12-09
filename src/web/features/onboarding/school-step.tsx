import { useForm } from "@tanstack/react-form";

import { LEVEL_LABELS, TRACK_LABELS, hasTrack } from "@/shared/levels";
import { schoolProfileSchema } from "@/shared/me";
import { useSchool, useSession, useViewer } from "@/web/features/session";
import { ChoiceToggle, ToggleRow, ToggleRows } from "@/web/lib/controls/toggle-rows";
import { Field, FieldError } from "@/web/lib/ui/field";
import { Label } from "@/web/lib/ui/label";
import { Switch } from "@/web/lib/ui/switch";

import { useSaveSchoolProfile } from "./onboarding-mutations";
import type { SchoolProfile } from "./onboarding-mutations";
import { StepForm } from "./step-form";
import type { OnboardingStepProps } from "./step-form";

const LEVEL_OPTIONS = (["2nde", "1re", "tle"] as const).map((value) => ({
  value,
  label: LEVEL_LABELS[value],
}));

const TRACK_OPTIONS = (["generale", "stmg"] as const).map((value) => ({
  value,
  label: TRACK_LABELS[value],
}));

/**
 * Level, voie and class as rows of toggles, the look of every choice in the app, then the offer
 * to tutor for the levels that can. The name was given on the step before and is saved here.
 */
export function SchoolStep({ name, onDone }: OnboardingStepProps & { name: string }) {
  const viewer = useViewer();
  const { features } = useSession();
  const school = useSchool();
  const save = useSaveSchoolProfile();

  const defaultValues: SchoolProfile = {
    level: viewer.level === "alumni" || viewer.level === null ? "2nde" : viewer.level,
    track: viewer.track ?? "generale",
    classId: viewer.classId ?? "",
    name,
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

  function pick(next: Partial<Pick<SchoolProfile, "level" | "track">>) {
    if (next.level) {
      form.setFieldValue("level", next.level);
    }

    if (next.track) {
      form.setFieldValue("track", next.track);
    }

    // The class belongs to a level and a voie: changing either asks for it again.
    form.setFieldValue("classId", "");
  }

  return (
    <StepForm onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe
        selector={(state) => ({ level: state.values.level, track: state.values.track })}
      >
        {({ level, track }) => (
          <form.Field name="classId">
            {(classField) => {
              const message = classField.state.meta.isTouched
                ? classField.state.meta.errors[0]?.message
                : undefined;

              const classes = school.classes.filter(
                (schoolClass) =>
                  schoolClass.level === level &&
                  schoolClass.active &&
                  // A class with no voie is mixed: it fits both.
                  (!hasTrack(level) || schoolClass.track === null || schoolClass.track === track),
              );

              return (
                <Field invalid={message !== undefined}>
                  <ToggleRows>
                    <ToggleRow title="Niveau">
                      {LEVEL_OPTIONS.map((option) => (
                        <ChoiceToggle
                          key={option.value}
                          onPressedChange={(isOn) => isOn && pick({ level: option.value })}
                          pressed={level === option.value}
                        >
                          {option.label}
                        </ChoiceToggle>
                      ))}
                    </ToggleRow>
                    {hasTrack(level) && (
                      <ToggleRow title="Voie">
                        {TRACK_OPTIONS.map((option) => (
                          <ChoiceToggle
                            key={option.value}
                            onPressedChange={(isOn) => isOn && pick({ track: option.value })}
                            pressed={track === option.value}
                          >
                            {option.label}
                          </ChoiceToggle>
                        ))}
                      </ToggleRow>
                    )}
                    <ToggleRow title="Classe">
                      {classes.length === 0 ? (
                        <p className="text-muted-foreground text-sm">
                          Aucune classe ouverte à ce niveau. Écrivez à l’équipe.
                        </p>
                      ) : (
                        classes.map((schoolClass) => (
                          <ChoiceToggle
                            key={schoolClass.id}
                            onPressedChange={(isOn) => {
                              if (isOn) {
                                classField.handleChange(schoolClass.id);

                                classField.handleBlur();
                              }
                            }}
                            pressed={classField.state.value === schoolClass.id}
                          >
                            {schoolClass.name}
                          </ChoiceToggle>
                        ))
                      )}
                    </ToggleRow>
                  </ToggleRows>
                  {message && <FieldError match>{message}</FieldError>}
                </Field>
              );
            }}
          </form.Field>
        )}
      </form.Subscribe>
      <form.Subscribe selector={(state) => state.values.level}>
        {(level) =>
          (level === "tle" || (level === "1re" && features.firstYearTutors)) && (
            <form.Field name="wantsToTutor">
              {(field) => (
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
              )}
            </form.Field>
          )
        }
      </form.Subscribe>
    </StepForm>
  );
}
