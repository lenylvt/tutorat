import { useState } from "react";

import { mondayOf } from "@/shared/calendar/iso-date";
import { weekOf } from "@/shared/calendar/school-week";
import { useSchool } from "@/web/features/session";
import { WeekNavigator } from "@/web/lib/controls/week-navigator";
import { formatCountOf, formatShortDay, formatTimeRange } from "@/web/lib/format";
import { UsersRoundIcon } from "@/web/lib/icons";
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

// Three weeks ahead at most: further out, neither side can say yet whether they will be free.
const MAX_WEEKS = 3;

/**
 * Open slots one week at a time, by day, each a toggle showing its start time and how many tutors
 * are free. Choices are kept across weeks; the count under the navigator says how many in all.
 */
export function SlotPicker({ slots, selected, onChange }: SlotPickerProps) {
  const school = useSchool();

  const weeks = [...new Set(slots.map((slot) => mondayOf(slot.date)))]
    .toSorted()
    .slice(0, MAX_WEEKS);

  const [pickedWeek, setPickedWeek] = useState<string | null>(null);
  const week = pickedWeek !== null && weeks.includes(pickedWeek) ? pickedWeek : weeks[0];
  const weekSlots = slots.filter((slot) => mondayOf(slot.date) === week);
  const days = [...new Set(weekSlots.map((slot) => slot.date))];
  const calendar = school.year ? { ...school.year, holidays: school.holidays } : null;
  const firstDay = days[0];
  const letter = calendar && firstDay ? weekOf(firstDay, calendar) : null;

  function toggle(key: string, isOn: boolean) {
    const next = new Set(selected);

    if (isOn) {
      next.add(key);
    } else {
      next.delete(key);
    }

    onChange(next);
  }

  if (week === undefined) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <WeekNavigator
          label={`${letter ? `Semaine ${letter}` : "Semaine"} · du ${formatShortDay(week)}`}
          onChange={setPickedWeek}
          value={week}
          weeks={weeks}
        />
        {selected.size > 0 && (
          <span className="text-muted-foreground text-sm tabular-nums" role="status">
            {formatCountOf(selected.size, "créneau choisi", "créneaux choisis")}
          </span>
        )}
      </div>
      <div className="flex flex-col divide-y rounded-xl border">
        {days.map((day) => {
          const daySlots = weekSlots.filter((slot) => slot.date === day);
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
    </div>
  );
}
