import { PersonCombobox } from "@/web/features/messages";
import { XIcon } from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";
import { Field, FieldLabel } from "@/web/lib/ui/field";

import type { PickedPerson } from "./picked-person";

type PersonFieldProps = {
  label: string;
  /** Leave out to search everyone. */
  role?: "student" | "tutor";
  value: PickedPerson | null;
  onChange: (person: PickedPerson | null) => void;
};

/** One person: search by name, then the name stays with a button to choose someone else. */
export function PersonField({ label, role, value, onChange }: PersonFieldProps) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      {value === null ? (
        <PersonCombobox
          label={label}
          onPick={(person) => onChange({ id: person.id, name: person.name })}
          role={role}
        />
      ) : (
        <div className="flex min-h-9 items-center justify-between gap-2 rounded-lg border px-3">
          <span className="truncate">{value.name}</span>
          <Button
            aria-label={`Choisir une autre personne que ${value.name}`}
            onClick={() => onChange(null)}
            size="icon-sm"
            variant="ghost"
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      )}
    </Field>
  );
}
