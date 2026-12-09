import { useState } from "react";

import { mondayOf } from "@/shared/calendar/iso-date";
import { weekOf } from "@/shared/calendar/school-week";
import type { SchoolCalendar } from "@/shared/calendar/school-week";
import { WeekNavigator } from "@/web/lib/controls/week-navigator";
import { formatCountOf, formatShortDay, formatTimeRange } from "@/web/lib/format";
import { UsersRoundIcon } from "@/web/lib/icons";

import { slotKey } from "./slot-keys";
import { ChoiceToggle, ToggleRow, ToggleRows } from "./toggle-rows";

/** A period that can be picked; `peopleCount` shows who is free on it, when that matters. */
export type PickerSlot = {
  date: string;
  periodNumber: number;
  startsAt: string | null;
  endsAt: string | null;
  peopleCount?: number;
};

type SlotPickerProps = {
  slots: ReadonlyArray<PickerSlot>;
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
  /** Names the weeks A or B; null outside a school year. */
  calendar: SchoolCalendar | null;
  /** How many weeks ahead are offered. */
  maxWeeks: number;
  /** One slot only: a tap replaces the choice instead of adding to it. */
  isSingle?: boolean;
  /** What `peopleCount` counts, for screen readers: "tuteur libre". */
  peopleLabel?: { singular: string; plural: string };
};

const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

/**
 * Open slots one week at a time, by day, each a toggle showing its start time (and how many
 * people are free on it). Only slots that can be taken are given: nothing shows that cannot be
 * picked. Choices are kept across weeks; the count beside the navigator says how many in all.
 */
export function SlotPicker({
  slots,
  selected,
  onChange,
  calendar,
  maxWeeks,
  isSingle = false,
  peopleLabel,
}: SlotPickerProps) {
  const weeks = [...new Set(slots.map((slot) => mondayOf(slot.date)))]
    .toSorted()
    .slice(0, maxWeeks);

  const [pickedWeek, setPickedWeek] = useState<string | null>(() => {
    const [first] = selected;

    return first === undefined ? null : mondayOf(first.split("#")[0] ?? "");
  });

  const week = pickedWeek !== null && weeks.includes(pickedWeek) ? pickedWeek : weeks[0];
  const weekSlots = slots.filter((slot) => mondayOf(slot.date) === week);
  const days = [...new Set(weekSlots.map((slot) => slot.date))];
  const firstDay = days[0];
  const letter = calendar && firstDay ? weekOf(firstDay, calendar) : null;

  function toggle(key: string, isOn: boolean) {
    const next = new Set(isSingle ? [] : selected);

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
        {!isSingle && selected.size > 0 && (
          <span className="text-muted-foreground text-sm tabular-nums" role="status">
            {formatCountOf(selected.size, "créneau choisi", "créneaux choisis")}
          </span>
        )}
      </div>
      <ToggleRows>
        {days.map((day) => {
          const daySlots = weekSlots.filter((slot) => slot.date === day);
          const chosen = daySlots.filter((slot) => selected.has(slotKey(slot))).length;

          return (
            <ToggleRow
              aside={
                !isSingle && chosen > 0 ? `${chosen} choisi${chosen > 1 ? "s" : ""}` : undefined
              }
              key={day}
              title={formatShortDay(day)}
            >
              {daySlots.map((slot) => {
                const key = slotKey(slot);

                const people =
                  slot.peopleCount !== undefined && peopleLabel
                    ? `, ${formatCountOf(slot.peopleCount, peopleLabel.singular, peopleLabel.plural)}`
                    : "";

                return (
                  <ChoiceToggle
                    aria-label={`${formatShortDay(day)}, ${formatTimeRange(slot.startsAt, slot.endsAt)}${people}`}
                    key={key}
                    onPressedChange={(isOn) => toggle(key, isOn)}
                    pressed={selected.has(key)}
                  >
                    {slot.startsAt ? timeFormat.format(new Date(slot.startsAt)) : ""}
                    {slot.peopleCount !== undefined && (
                      <span className="flex items-center gap-0.5 font-normal text-muted-foreground text-xs in-data-pressed:text-primary-foreground">
                        <UsersRoundIcon aria-hidden="true" className="size-3" />
                        {slot.peopleCount}
                      </span>
                    )}
                  </ChoiceToggle>
                );
              })}
            </ToggleRow>
          );
        })}
      </ToggleRows>
    </div>
  );
}
