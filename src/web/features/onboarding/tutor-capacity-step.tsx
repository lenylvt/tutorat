import { useState } from "react";

import { useViewer } from "@/web/features/session";
import { Button } from "@/web/lib/ui/button";
import { CardPanel } from "@/web/lib/ui/card";
import { Label } from "@/web/lib/ui/label";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/web/lib/ui/number-field";
import { Spinner } from "@/web/lib/ui/spinner";

import { useSaveMaxStudents } from "./onboarding-mutations";

export function TutorCapacityStep({ onDone }: { onDone: () => void }) {
  const viewer = useViewer();
  const [maxStudents, setMaxStudents] = useState(viewer.maxStudents);
  const save = useSaveMaxStudents();

  return (
    <CardPanel className="flex flex-col gap-5">
      <NumberField
        max={12}
        min={1}
        onValueChange={(value) => setMaxStudents(value ?? 3)}
        size="lg"
        value={maxStudents}
      >
        <Label>Élèves au plus par séance</Label>
        <NumberFieldGroup>
          <NumberFieldDecrement aria-label="Un élève de moins" />
          <NumberFieldInput />
          <NumberFieldIncrement aria-label="Un élève de plus" />
        </NumberFieldGroup>
      </NumberField>
      <Button
        disabled={save.isPending}
        onClick={() =>
          save.mutate(
            {
              name: viewer.name,
              personalEmail: viewer.personalEmail ?? "",
              classId: viewer.classId ?? "",
              maxStudents,
            },
            { onSuccess: onDone },
          )
        }
        size="lg"
      >
        {save.isPending && <Spinner aria-hidden="true" />}
        Continuer
      </Button>
    </CardPanel>
  );
}
