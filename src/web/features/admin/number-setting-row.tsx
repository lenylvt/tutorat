import { useState } from "react";

import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/web/lib/ui/number-field";

type NumberSettingRowProps = {
  label: string;
  description: string;
  unit: string;
  max: number;
  value: number;
  isDisabled: boolean;
  onCommit: (value: number) => void;
};

/** Saved when the field is left or a step button is pressed, not on every keystroke. */
export function NumberSettingRow({
  label,
  description,
  unit,
  max,
  value,
  isDisabled,
  onCommit,
}: NumberSettingRowProps) {
  const [draft, setDraft] = useState<number | null>(value);

  function commit(next: number | null) {
    if (next !== null && next !== value) {
      onCommit(next);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3">
      <NumberField
        // The coss root stacks its children; a settings row lays them side by side like the switch rows.
        className="flex-row flex-wrap items-center gap-3"
        disabled={isDisabled}
        max={max}
        min={0}
        onValueChange={setDraft}
        onValueCommitted={commit}
        value={draft}
      >
        <span className="flex min-w-0 flex-1 basis-56 flex-col items-start gap-0.5 text-left">
          <span className="font-medium">{label}</span>
          <span className="text-muted-foreground text-sm">{description}</span>
        </span>
        <span className="flex items-center gap-2">
          <NumberFieldGroup className="w-32">
            <NumberFieldDecrement aria-label={`${label} : moins`} />
            <NumberFieldInput aria-label={`${label} (${unit})`} />
            <NumberFieldIncrement aria-label={`${label} : plus`} />
          </NumberFieldGroup>
          <span className="text-muted-foreground text-sm">{unit}</span>
        </span>
      </NumberField>
    </div>
  );
}
