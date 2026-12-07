import { Segmented } from "@/web/lib/controls/segmented";
import { Field, FieldDescription, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { Label } from "@/web/lib/ui/label";
import { Textarea } from "@/web/lib/ui/textarea";

import type { Suspension } from "./suspension";

const KINDS = [
  { value: "suspended", label: "Suspendre" },
  { value: "blocked", label: "Bloquer" },
] as const;

type SuspensionFieldsProps = {
  value: Suspension;
  onChange: (value: Suspension) => void;
  error: string | null;
};

/** Two texts: the reason the team keeps, and the message the person sees. */
export function SuspensionFields({ value, onChange, error }: SuspensionFieldsProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label>Mesure</Label>
        <Segmented
          label="Mesure"
          onChange={(kind) =>
            onChange({ ...value, kind, endsOn: kind === "blocked" ? null : value.endsOn })
          }
          options={KINDS}
          value={value.kind}
        />
      </div>
      {value.kind === "suspended" && (
        <Field>
          <FieldLabel>Jusqu’au</FieldLabel>
          <Input
            onChange={(event) =>
              onChange({ ...value, endsOn: event.target.value === "" ? null : event.target.value })
            }
            type="date"
            value={value.endsOn ?? ""}
          />
          <FieldDescription>Vide : jusqu’à ce que l’équipe lève la suspension.</FieldDescription>
        </Field>
      )}
      <Field>
        <FieldLabel>Raison interne</FieldLabel>
        <Textarea
          maxLength={1000}
          onChange={(event) => onChange({ ...value, internalReason: event.target.value })}
          value={value.internalReason}
        />
        <FieldDescription>Visible seulement par l’équipe.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Message à la personne</FieldLabel>
        <Textarea
          maxLength={1000}
          onChange={(event) => onChange({ ...value, messageToUser: event.target.value })}
          value={value.messageToUser}
        />
      </Field>
      {error && <p className="text-destructive-foreground text-sm">{error}</p>}
    </div>
  );
}
