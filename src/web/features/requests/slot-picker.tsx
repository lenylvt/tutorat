import { UsersRoundIcon } from "@/web/lib/icons";

import { formatShortDay, formatTimeRange } from "@/web/lib/format";
import { Toggle } from "@/web/lib/ui/toggle";

import type { OpenSlot } from "./request-queries";
import { slotKey } from "./slot-keys";

type SlotPickerProps = {
  slots: ReadonlyArray<OpenSlot>;
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
};

const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

/**
 * Open slots by day, each a toggle showing its start time and how many tutors are free: four
 * weeks of periods fit on a phone screen, where one checkbox row per period made a list too long
 * to scan.
 */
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
    <div className="flex flex-col divide-y rounded-xl border">
      {days.map((day) => {
        const daySlots = slots.filter((slot) => slot.date === day);
        const chosen = daySlots.filter((slot) => selected.has(slotKey(slot))).length;

        return (
          <fieldset className="flex flex-col gap-2 px-4 py-3" key={day}>
            <legend className="contents">
              <span className="flex items-center justify-between font-medium first-letter:uppercase">
                {formatShortDay(day)}
                {chosen > 0 && (
                  <span className="font-normal text-muted-foreground text-sm tabular-nums">
                    {chosen} choisi{chosen > 1 ? "s" : ""}
                  </span>
                )}
              </span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {daySlots.map((slot) => {
                const key = slotKey(slot);
                const tutors = `${slot.tutorCount} tuteur${slot.tutorCount > 1 ? "s" : ""} libre${slot.tutorCount > 1 ? "s" : ""}`;

                return (
                  <Toggle
                    aria-label={`${formatShortDay(day)}, ${formatTimeRange(slot.startsAt, slot.endsAt)}, ${tutors}`}
                    // The outline toggle paints its own pressed fill in dark mode: a chosen slot stays filled.
                    className="tabular-nums data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground dark:data-pressed:bg-primary"
                    key={key}
                    onPressedChange={(isOn) => toggle(key, isOn)}
                    pressed={selected.has(key)}
                    variant="outline"
                  >
                    {timeFormat.format(new Date(slot.startsAt))}
                    <span className="flex items-center gap-0.5 font-normal text-muted-foreground text-xs in-data-pressed:text-primary-foreground">
                      <UsersRoundIcon aria-hidden="true" className="size-3" />
                      {slot.tutorCount}
                    </span>
                  </Toggle>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
