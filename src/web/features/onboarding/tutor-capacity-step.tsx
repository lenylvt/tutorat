import { useState } from "react";

import { useViewer } from "@/web/features/session";
import { Label } from "@/web/lib/ui/label";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/web/lib/ui/number-field";

import { useSaveMaxStudents } from "./onboarding-mutations";
import { StepForm } from "./step-form";
import type { OnboardingStepProps } from "./step-form";

export function TutorCapacityStep({ onDone }: OnboardingStepProps) {
  const viewer = useViewer();
  const [maxStudents, setMaxStudents] = useState(viewer.maxStudents);
  const save = useSaveMaxStudents();

  return (
    <StepForm
      onSubmit={() =>
        save.mutate(
          { name: viewer.name, classId: viewer.classId ?? "", maxStudents },
          { onSuccess: onDone },
        )
      }
    >
      <NumberField
        max={12}
        min={1}
        onValueChange={(value) => setMaxStudents(value ?? 3)}
        value={maxStudents}
      >
        <Label>Élèves au plus par séance</Label>
        <NumberFieldGroup className="max-w-40">
          <NumberFieldDecrement aria-label="Un élève de moins" />
          <NumberFieldInput />
          <NumberFieldIncrement aria-label="Un élève de plus" />
        </NumberFieldGroup>
      </NumberField>
    </StepForm>
  );
}
