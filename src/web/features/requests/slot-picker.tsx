import { formatShortDay, formatTimeRange } from "@/web/lib/format";
import { Checkbox } from "@/web/lib/ui/checkbox";
import { Label } from "@/web/lib/ui/label";

import type { OpenSlot } from "./request-queries";
import { slotKey } from "./slot-keys";

type SlotPickerProps = {
  slots: ReadonlyArray<OpenSlot>;
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
};

/** Open slots by day, each with how many tutors are free then. */
export function SlotPicker({ slots, selected, onChange }: SlotPickerProps) {
  const days = [...new Set(slots.map((slot) => slot.date))];

  function toggle(key: string, isOn: boolean) {
    const next = new Set(selected);

    if (isOn) {
      next.add(key);
    } else {
      next.delete(key);
    }

    onChange(next);
  }

  return (
    <div className="flex flex-col gap-4">
      {days.map((day) => (
        <fieldset className="flex flex-col gap-1" key={day}>
          <legend className="pb-1 font-medium">{formatShortDay(day)}</legend>
          {slots
            .filter((slot) => slot.date === day)
            .map((slot) => {
              const key = slotKey(slot);
              const id = `slot-${key}`;

              return (
                <Label
                  className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-normal hover:bg-accent/50"
                  htmlFor={id}
                  key={key}
                >
                  <Checkbox
                    checked={selected.has(key)}
                    id={id}
                    onCheckedChange={(isOn) => toggle(key, isOn)}
                  />
                  <span className="flex-1 tabular-nums">
                    {formatTimeRange(slot.startsAt, slot.endsAt)}
                  </span>
                  <span className="text-muted-foreground text-sm tabular-nums">
                    {slot.tutorCount} tuteur{slot.tutorCount > 1 ? "s" : ""}
                  </span>
                </Label>
              );
            })}
        </fieldset>
      ))}
    </div>
  );
}
