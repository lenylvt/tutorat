import { PersonCombobox } from "@/web/features/messages";
import { XIcon } from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";
import { Field, FieldLabel } from "@/web/lib/ui/field";

import type { PickedPerson } from "./picked-person";

type PeopleFieldProps = {
  label: string;
  value: ReadonlyArray<PickedPerson>;
  onChange: (people: Array<PickedPerson>) => void;
};

/** Several students: each pick adds a name, each name has its own remove button. */
export function PeopleField({ label, value, onChange }: PeopleFieldProps) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <PersonCombobox
        label={label}
        onPick={(person) => {
          if (!value.some((picked) => picked.id === person.id)) {
            onChange([...value, { id: person.id, name: person.name }]);
          }
        }}
        role="student"
      />
      {value.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {value.map((person) => (
            <li
              className="flex min-h-9 items-center justify-between gap-2 ps-3 pe-1"
              key={person.id}
            >
              <span className="truncate">{person.name}</span>
              <Button
                aria-label={`Retirer ${person.name}`}
                onClick={() => onChange(value.filter((picked) => picked.id !== person.id))}
                size="icon-sm"
                variant="ghost"
              >
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}
