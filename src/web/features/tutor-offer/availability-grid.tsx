import { CopyIcon } from "@/web/lib/icons";
import { useState } from "react";
import type { z } from "zod";

import { formatClock } from "@/shared/calendar/format-day";
import type { availabilitySlotSchema } from "@/shared/tutor";
import { useSchool } from "@/web/features/session";
import { cn } from "@/web/lib/cn";
import { Segmented } from "@/web/lib/controls/segmented";
import { Button } from "@/web/lib/ui/button";

type AvailabilitySlot = z.infer<typeof availabilitySlotSchema>;

const DAY_NAMES = ["", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const DAY_SHORT = ["", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam."];

const WEEK_OPTIONS = [
  { value: "A", label: "Semaine A" },
  { value: "B", label: "Semaine B" },
] as const;

type AvailabilityGridProps = {
  slots: ReadonlyArray<AvailabilitySlot>;
  onChange: (slots: Array<AvailabilitySlot>) => void;
};

function slotKey(slot: { dayOfWeek: number; periodNumber: number; week: string }) {
  return `${slot.dayOfWeek}:${slot.periodNumber}:${slot.week}`;
}

/** Day × period grid, one tab per week (A/B), every period of the bell schedule including lunch and Wednesday afternoon. */
export function AvailabilityGrid({ slots, onChange }: AvailabilityGridProps) {
  const school = useSchool();
  const [week, setWeek] = useState<"A" | "B">("A");

  const days = [...new Set(school.periods.map((period) => period.dayOfWeek))].toSorted(
    (a, b) => a - b,
  );

  const numbers = [...new Set(school.periods.map((period) => period.number))].toSorted(
    (a, b) => a - b,
  );

  const chosen = new Set(slots.map(slotKey));

  function toggle(dayOfWeek: number, periodNumber: number) {
    const key = slotKey({ dayOfWeek, periodNumber, week });

    onChange(
      chosen.has(key)
        ? slots.filter((slot) => slotKey(slot) !== key)
        : [...slots, { dayOfWeek, periodNumber, week }],
    );
  }

  function copyAToB() {
    onChange([
      ...slots.filter((slot) => slot.week === "A"),
      ...slots.filter((slot) => slot.week === "A").map((slot) => ({ ...slot, week: "B" as const })),
    ]);

    setWeek("B");
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          className="grow"
          label="Semaine"
          onChange={setWeek}
          options={WEEK_OPTIONS}
          value={week}
        />
        <Button onClick={copyAToB} size="sm" variant="outline">
          <CopyIcon aria-hidden="true" />
          Copier A vers B
        </Button>
      </div>
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `auto repeat(${days.length}, minmax(0, 1fr))` }}
      >
        <span />
        {days.map((day) => (
          <span className="pb-1 text-center font-medium text-muted-foreground text-xs" key={day}>
            {DAY_SHORT[day]}
          </span>
        ))}
        {numbers.map((number) => {
          const first = school.periods.find((period) => period.number === number);

          return [
            <span
              className="flex items-center pe-1 text-muted-foreground text-xs tabular-nums"
              key={`label-${number}`}
            >
              {first ? formatClock(first.startsAt) : number}
            </span>,
            ...days.map((day) => {
              const period = school.periods.find(
                (candidate) => candidate.dayOfWeek === day && candidate.number === number,
              );

              const isOn = chosen.has(slotKey({ dayOfWeek: day, periodNumber: number, week }));

              if (!period) {
                return <span key={`${day}-${number}`} />;
              }

              return (
                <button
                  aria-label={`${DAY_NAMES[day]}, ${formatClock(period.startsAt)} à ${formatClock(period.endsAt)}, semaine ${week}`}
                  aria-pressed={isOn}
                  className={cn(
                    "min-h-11 rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-ring sm:min-h-9",
                    isOn
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background hover:bg-black/4 dark:hover:bg-white/6",
                  )}
                  key={`${day}-${number}`}
                  onClick={() => toggle(day, number)}
                  type="button"
                />
              );
            }),
          ];
        })}
      </div>
    </div>
  );
}
