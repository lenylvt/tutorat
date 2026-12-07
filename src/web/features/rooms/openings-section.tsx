import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { formatPeriod, formatPeriodStart } from "@/shared/calendar/format-period";
import { useSchool } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { cn } from "@/web/lib/cn";
import { Section } from "@/web/lib/screen/section";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";

type Week = "both" | "A" | "B";

type Opening = { dayOfWeek: number; periodNumber: number; week: Week };

const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];

const NEXT_RULE = { none: "both", both: "A", A: "B", B: "none" } as const;

const RULE_LABELS = { none: "Fermé", both: "A et B", A: "Sem. A", B: "Sem. B" } as const;

function cellKey(dayOfWeek: number, periodNumber: number) {
  return `${dayOfWeek}-${periodNumber}`;
}

/** When the room is free for tutoring: each cell cycles closed → every week → week A → week B. */
export function OpeningsSection({
  roomId,
  openings,
  canEdit,
}: {
  roomId: string;
  openings: Array<Opening>;
  canEdit: boolean;
}) {
  const school = useSchool();
  const queryClient = useQueryClient();

  const [cells, setCells] = useState(
    () =>
      new Map(
        openings.map((opening) => [cellKey(opening.dayOfWeek, opening.periodNumber), opening.week]),
      ),
  );

  const days = [...new Set(school.periods.map((period) => period.dayOfWeek))].toSorted(
    (left, right) => left - right,
  );

  const numbers = [...new Set(school.periods.map((period) => period.number))].toSorted(
    (left, right) => left - right,
  );

  const save = useMutation({
    mutationFn: async (next: Array<Opening>) =>
      call(api.api.rooms[":id"].openings.$put({ param: { id: roomId }, json: { openings: next } })),
    onSuccess: () => toastSuccess("Créneaux enregistrés"),
    onError: (error, next) => toastError(error, () => save.mutate(next)),
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["rooms"] }),
  });

  function toOpenings() {
    return [...cells.entries()].flatMap(([key, week]) => {
      const [dayOfWeek, periodNumber] = key.split("-").map(Number);

      return dayOfWeek === undefined || periodNumber === undefined
        ? []
        : [{ dayOfWeek, periodNumber, week }];
    });
  }

  if (numbers.length === 0) {
    return (
      <Section title="Créneaux d’ouverture">
        <p className="text-muted-foreground">
          Renseignez d’abord les horaires des cours dans Établissement, onglet Calendrier.
        </p>
      </Section>
    );
  }

  return (
    <Section
      description="Touchez une case pour passer de fermé à toutes les semaines, puis semaine A, puis semaine B."
      title="Créneaux d’ouverture"
    >
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1 text-sm">
          <thead>
            <tr>
              <th className="font-normal text-muted-foreground">Heure</th>
              {days.map((day) => (
                <th className="font-normal text-muted-foreground" key={day}>
                  {DAYS[day - 1]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {numbers.map((number) => (
              <tr key={number}>
                <td className="text-center font-medium tabular-nums">
                  {formatPeriodStart(school.periods, number)}
                </td>
                {days.map((day) => {
                  const exists = school.periods.some(
                    (period) => period.dayOfWeek === day && period.number === number,
                  );

                  const rule = cells.get(cellKey(day, number)) ?? "none";

                  return (
                    <td key={day}>
                      {exists && (
                        <button
                          aria-label={`${DAYS[day - 1]} ${formatPeriod(school.periods, number, day)} : ${RULE_LABELS[rule]}`}
                          className={cn(
                            "flex h-11 w-full min-w-14 items-center justify-center rounded-md border text-xs focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default",
                            rule === "none"
                              ? "text-muted-foreground"
                              : "border-primary/40 bg-primary/10 font-medium",
                          )}
                          disabled={!canEdit}
                          onClick={() => {
                            const next = new Map(cells);
                            const nextRule = NEXT_RULE[rule];

                            if (nextRule === "none") {
                              next.delete(cellKey(day, number));
                            } else {
                              next.set(cellKey(day, number), nextRule);
                            }

                            setCells(next);
                          }}
                          type="button"
                        >
                          {RULE_LABELS[rule]}
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canEdit && (
        <Button
          className="mt-3"
          disabled={save.isPending}
          onClick={() => save.mutate(toOpenings())}
        >
          {save.isPending ? "Enregistrement…" : "Enregistrer les créneaux"}
        </Button>
      )}
    </Section>
  );
}
