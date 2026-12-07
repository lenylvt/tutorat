import { formatClock } from "@/shared/calendar/format-day";
import { useSchool } from "@/web/features/session";
import { cn } from "@/web/lib/cn";

import type { PersonFile } from "./people-queries";

const DAY_SHORT = ["", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam."];

function weekLabel(weeks: ReadonlySet<string>) {
  if (weeks.has("A") && weeks.has("B")) {
    return "A et B";
  }

  return weeks.has("A") ? "A" : weeks.has("B") ? "B" : "";
}

/** A tutor's free periods at a glance: days across, periods down, each cell saying which weeks. */
export function PersonAvailability({ slots }: { slots: PersonFile["availabilities"] }) {
  const school = useSchool();

  const days = [...new Set(school.periods.map((period) => period.dayOfWeek))].toSorted(
    (a, b) => a - b,
  );

  const numbers = [...new Set(school.periods.map((period) => period.number))].toSorted(
    (a, b) => a - b,
  );

  const weeksAt = new Map<string, Set<string>>();

  for (const slot of slots) {
    const key = `${slot.dayOfWeek}:${slot.periodNumber}`;
    const weeks = weeksAt.get(key) ?? new Set<string>();

    weeks.add(slot.week);

    weeksAt.set(key, weeks);
  }

  if (slots.length === 0) {
    return <p className="text-muted-foreground">Aucune dispo déclarée.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto">
        <table className="w-full min-w-md border-separate border-spacing-1 text-sm">
          <thead>
            <tr>
              <th className="w-20 text-left font-normal text-muted-foreground" scope="col">
                Heure
              </th>
              {days.map((day) => (
                <th className="font-medium" key={day} scope="col">
                  {DAY_SHORT[day]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {numbers.map((number) => {
              const start = school.periods.find((period) => period.number === number)?.startsAt;

              return (
                <tr key={number}>
                  <th className="text-left font-normal tabular-nums" scope="row">
                    {start ? formatClock(start) : `Heure ${number}`}
                  </th>
                  {days.map((day) => {
                    const label = weekLabel(weeksAt.get(`${day}:${number}`) ?? new Set());

                    const hasPeriod = school.periods.some(
                      (period) => period.dayOfWeek === day && period.number === number,
                    );

                    return (
                      <td
                        className={cn(
                          "h-9 rounded-md text-center",
                          label !== ""
                            ? "bg-primary/12 font-medium text-foreground"
                            : hasPeriod
                              ? "bg-muted"
                              : "",
                        )}
                        key={day}
                      >
                        {label}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground text-sm">
        « A », « B » : libre cette semaine-là seulement. « A et B » : libre toutes les semaines.
      </p>
    </div>
  );
}
