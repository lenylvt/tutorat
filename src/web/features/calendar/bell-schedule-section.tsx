import { PlusIcon } from "@/web/lib/icons";
import { useState } from "react";

import { Section } from "@/web/lib/screen/section";
import { toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Checkbox } from "@/web/lib/ui/checkbox";
import { Input } from "@/web/lib/ui/input";

import type { BellRow } from "./bell-rows";
import { WEEK_DAYS, bellRowProblem, fromBellRows, toBellRows } from "./bell-rows";
import type { TeamCalendar } from "./calendar-queries";
import { useCalendarMutations } from "./calendar-queries";

/** The lycée's hours (M1, M2…): lessons are booked on these periods, never on free times. */
export function BellScheduleSection({
  periods,
  canEdit,
}: {
  periods: TeamCalendar["periods"];
  canEdit: boolean;
}) {
  const { savePeriods } = useCalendarMutations();
  const [rows, setRows] = useState(() => toBellRows(periods));
  const [error, setError] = useState<string | null>(null);

  function change(number: number, patch: Partial<BellRow>) {
    setRows(rows.map((row) => (row.number === number ? { ...row, ...patch } : row)));
  }

  return (
    <Section
      hint="Une ligne par heure de cours, cochée les jours où elle existe."
      title="Horaires des cours"
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();

          const problem = rows.map(bellRowProblem).find((message) => message !== null);

          if (problem) {
            setError(problem);

            return;
          }

          setError(null);

          savePeriods.mutate(fromBellRows(rows), {
            onSuccess: () => toastSuccess("Horaires enregistrés"),
          });
        }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-2 pr-2 font-normal">Heure</th>
                <th className="py-2 pr-2 font-normal">Début</th>
                <th className="py-2 pr-2 font-normal">Fin</th>
                {WEEK_DAYS.map((weekDay) => (
                  <th className="px-1 py-2 text-center font-normal" key={weekDay.day}>
                    {weekDay.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr className="border-t" key={row.number}>
                  <td className="py-2 pr-2 font-medium tabular-nums">{row.number}</td>
                  <td className="py-2 pr-2">
                    <Input
                      aria-label={`Début de l’heure ${row.number}`}
                      className="w-28"
                      disabled={!canEdit}
                      onChange={(event) => change(row.number, { startsAt: event.target.value })}
                      type="time"
                      value={row.startsAt}
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <Input
                      aria-label={`Fin de l’heure ${row.number}`}
                      className="w-28"
                      disabled={!canEdit}
                      onChange={(event) => change(row.number, { endsAt: event.target.value })}
                      type="time"
                      value={row.endsAt}
                    />
                  </td>
                  {WEEK_DAYS.map((weekDay) => (
                    <td className="px-1 py-2 text-center" key={weekDay.day}>
                      <Checkbox
                        aria-label={`Heure ${row.number} le ${weekDay.label}`}
                        checked={row.days.includes(weekDay.day)}
                        disabled={!canEdit}
                        onCheckedChange={(checked) =>
                          change(row.number, {
                            days: checked
                              ? [...row.days, weekDay.day]
                              : row.days.filter((day) => day !== weekDay.day),
                          })
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <p className="text-muted-foreground">
            Ajoutez la première heure de cours (par exemple 8:00 – 8:55).
          </p>
        )}
        {error && (
          <p className="text-destructive-foreground text-xs" role="alert">
            {error}
          </p>
        )}
        {canEdit && (
          <div className="flex flex-wrap gap-2 max-sm:*:flex-1">
            <Button
              onClick={() => {
                const last = rows.at(-1);

                setRows([
                  ...rows,
                  {
                    number: (last?.number ?? 0) + 1,
                    startsAt: last?.endsAt ?? "",
                    endsAt: "",
                    days: last?.days ?? [1, 2, 3, 4, 5],
                  },
                ]);
              }}
              variant="outline"
            >
              <PlusIcon aria-hidden="true" />
              Ajouter une heure
            </Button>
            {rows.length > 0 && (
              <Button onClick={() => setRows(rows.slice(0, -1))} variant="ghost">
                Retirer la dernière
              </Button>
            )}
            <Button className="ms-auto" type="submit">
              Enregistrer les horaires
            </Button>
          </div>
        )}
      </form>
    </Section>
  );
}
