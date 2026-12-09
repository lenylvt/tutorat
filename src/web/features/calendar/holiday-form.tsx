import { useState } from "react";

import { holidaySchema } from "@/shared/team/calendar";
import { Button } from "@/web/lib/ui/button";
import { Input } from "@/web/lib/ui/input";

import type { HolidayDraft } from "./calendar-queries";

type HolidayFormProps = {
  initial: HolidayDraft;
  submitLabel: string;
  onSave: (draft: HolidayDraft) => void;
  onCancel?: () => void;
};

/** One line: label, first and last day off. */
export function HolidayForm({ initial, submitLabel, onSave, onCancel }: HolidayFormProps) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="flex flex-col gap-2 px-4 py-3"
      onSubmit={(event) => {
        event.preventDefault();

        const parsed = holidaySchema.safeParse(draft);

        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Remplissez le nom et les deux dates.");

          return;
        }

        setError(null);

        onSave(parsed.data);

        setDraft(initial);
      }}
    >
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <Input
          aria-label="Nom des vacances"
          maxLength={60}
          onChange={(event) => setDraft({ ...draft, label: event.target.value })}
          placeholder="Vacances de la Toussaint"
          value={draft.label}
        />
        <Input
          aria-label="Premier jour sans cours"
          onChange={(event) => setDraft({ ...draft, startsOn: event.target.value })}
          type="date"
          value={draft.startsOn}
        />
        <Input
          aria-label="Dernier jour sans cours"
          onChange={(event) => setDraft({ ...draft, endsOn: event.target.value })}
          type="date"
          value={draft.endsOn}
        />
        <div className="flex gap-2 max-sm:*:flex-1">
          {onCancel && (
            <Button onClick={onCancel} variant="ghost">
              Annuler
            </Button>
          )}
          <Button type="submit" variant="outline">
            {submitLabel}
          </Button>
        </div>
      </div>
      {error && (
        <p className="text-destructive-foreground text-xs" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
