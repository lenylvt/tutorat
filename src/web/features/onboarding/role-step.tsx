import { useState } from "react";

import { teacherProfileSchema } from "@/shared/me";
import { ChoiceCards } from "@/web/lib/controls/choice-cards";
import type { ChoiceCard } from "@/web/lib/controls/choice-cards";
import { GraduationCapIcon, PresentationIcon } from "@/web/lib/icons";
import { Field, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";

import { useSaveTeacherProfile } from "./onboarding-mutations";
import type { OnboardingRole } from "./onboarding-steps";
import { StepForm } from "./step-form";
import type { OnboardingStepProps } from "./step-form";

const ROLES = [
  {
    value: "student",
    icon: GraduationCapIcon,
    title: "Élève",
    description: "Demander de l’aide, et en donner si vous êtes en première ou en terminale.",
  },
  {
    value: "teacher",
    icon: PresentationIcon,
    title: "Prof",
  },
] satisfies ReadonlyArray<ChoiceCard<OnboardingRole>>;

type RoleStepProps = OnboardingStepProps & {
  role: OnboardingRole;
  name: string;
  onRoleChange: (role: OnboardingRole) => void;
  onNameChange: (name: string) => void;
};

/**
 * The name everyone sees, then student or teacher, as in a help request's first choice. A teacher
 * is saved here, having nothing else to give; a student's name goes with the class step.
 */
export function RoleStep({ role, name, onRoleChange, onNameChange, onDone }: RoleStepProps) {
  const saveTeacher = useSaveTeacherProfile();
  const [error, setError] = useState<string | null>(null);

  return (
    <StepForm
      onSubmit={() => {
        const parsed = teacherProfileSchema.safeParse({ name });

        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Indiquez votre prénom et votre nom.");

          return;
        }

        if (role === "teacher") {
          saveTeacher.mutate(parsed.data, { onSuccess: onDone });
        } else {
          onDone();
        }
      }}
    >
      <Field invalid={error !== null}>
        <FieldLabel>Prénom et nom</FieldLabel>
        <Input
          autoComplete="name"
          className="pointer-coarse:text-[16px]"
          onChange={(event) => {
            onNameChange(event.target.value);

            setError(null);
          }}
          value={name}
        />
        {error && <FieldError match>{error}</FieldError>}
      </Field>
      <ChoiceCards label="Vous êtes" onChange={onRoleChange} options={ROLES} value={role} />
    </StepForm>
  );
}
