import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarOffIcon, XIcon } from "@/web/lib/icons";
import { useState } from "react";

import { addDays, dayOfWeek } from "@/shared/calendar/iso-date";
import { formatPeriod } from "@/shared/calendar/format-period";
import { useSchool } from "@/web/features/session";
import { formatDay } from "@/shared/calendar/format-day";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { todayInParis } from "@/web/lib/today";
import { Section } from "@/web/lib/screen/section";
import { toastError } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Field, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";

import { availabilityQuery } from "./tutor-queries";

type Exception = { id: string; date: string; periodNumber: number | null; isAvailable: boolean };

/** "Je ne suis pas là le…": a date, one tap. Removing it brings the usual availability back. */
export function ExceptionsSection({ exceptions }: { exceptions: ReadonlyArray<Exception> }) {
  const school = useSchool();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(() => addDays(todayInParis(), 1));

  const add = useMutation({
    mutationFn: async (day: string) =>
      call(
        api.api.tutor.exceptions.$post({
          json: { date: day, periodNumber: null, isAvailable: false },
        }),
      ),
    onError: (error, day) => toastError(error, () => add.mutate(day)),
    onSettled: async () => queryClient.invalidateQueries(availabilityQuery),
  });

  const remove = useMutation({
    mutationFn: async (id: string) =>
      call(api.api.tutor.exceptions[":id"].$delete({ param: { id } })),
    onMutate: async (id) => {
      await queryClient.cancelQueries(availabilityQuery);

      queryClient.setQueryData(availabilityQuery.queryKey, (current) =>
        current
          ? {
              ...current,
              exceptions: current.exceptions.filter((exception) => exception.id !== id),
            }
          : current,
      );
    },
    onError: (error) => toastError(error),
    onSettled: async () => queryClient.invalidateQueries(availabilityQuery),
  });

  const absences = exceptions.filter((exception) => !exception.isAvailable);

  return (
    <Section title="Je ne suis pas là le…">
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();

          add.mutate(date);
        }}
      >
        <Field className="flex-1">
          <FieldLabel>Date</FieldLabel>
          <Input
            min={todayInParis()}
            onChange={(event) => setDate(event.target.value)}
            type="date"
            value={date}
          />
        </Field>
        <Button disabled={add.isPending} type="submit">
          <CalendarOffIcon aria-hidden="true" />
          Absent ce jour
        </Button>
      </form>
      {absences.length > 0 && (
        <ul className="mt-4 flex flex-col divide-y">
          {absences.map((exception) => (
            <li className="flex items-center justify-between gap-2 py-2" key={exception.id}>
              <span>
                {formatDay(exception.date)}
                {exception.periodNumber !== null && (
                  <span className="text-muted-foreground">
                    {" "}
                    ·{" "}
                    {formatPeriod(
                      school.periods,
                      exception.periodNumber,
                      dayOfWeek(exception.date),
                    )}
                  </span>
                )}
              </span>
              <Button
                aria-label={`Retirer l’absence du ${formatDay(exception.date)}`}
                onClick={() => remove.mutate(exception.id)}
                size="icon-sm"
                variant="ghost"
              >
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
