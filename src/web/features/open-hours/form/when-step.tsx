import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { addDays, dayOfWeek, mondayOf } from "@/shared/calendar/iso-date";
import { parisInstant, parisTime } from "@/shared/calendar/paris-time";
import { weekOf } from "@/shared/calendar/school-week";
import { weeklyDates } from "@/shared/calendar/weekly-dates";
import { myLessonsQuery } from "@/web/features/lessons";
import { useSchool } from "@/web/features/session";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { Segmented } from "@/web/lib/controls/segmented";
import { parseSlotKeys, slotKey } from "@/web/lib/controls/slot-keys";
import { SlotPicker } from "@/web/lib/controls/slot-picker";
import { formatShortDay } from "@/web/lib/format";
import { CalendarXIcon } from "@/web/lib/icons";
import { EmptyState, LoadingRows } from "@/web/lib/screen/status-views";
import { todayInParis } from "@/web/lib/today";
import { Field, FieldLabel } from "@/web/lib/ui/field";

import { startPeriods } from "./start-periods";

export type PickedPeriod = { date: string; periodNumber: number };

const DURATIONS = [
  { value: "1", label: "1 heure" },
  { value: "2", label: "2 heures" },
  { value: "3", label: "3 heures" },
] as const;

const WEEKS_OPTIONS = [1, 2, 4, 6, 8, 12].map((weeks) => ({
  value: String(weeks),
  label: weeks === 1 ? "Une seule fois" : `Chaque semaine, ${weeks} semaines`,
}));

// Far enough to plan a term's sessions.
const MAX_WEEKS = 12;

type WhenStepProps = {
  periodCount: number;
  picked: PickedPeriod | null;
  weeks: number;
  error: string | null;
  onPeriodCountChange: (count: number) => void;
  onPickedChange: (next: PickedPeriod | null) => void;
  onWeeksChange: (weeks: number) => void;
};

/**
 * Length first, since it decides which starts fit; then the start, in the same slot picker as a
 * help request, offering only the times the teacher is free; then the repetition, with the dates
 * it gives once holidays are skipped.
 */
export function WhenStep({
  periodCount,
  picked,
  weeks,
  error,
  onPeriodCountChange,
  onPickedChange,
  onWeeksChange,
}: WhenStepProps) {
  const school = useSchool();
  const calendar = school.year ? { ...school.year, holidays: school.holidays } : null;
  const lessons = useQuery(myLessonsQuery("upcoming"));
  // Read once when the step opens: a period that starts while the teacher picks is refused by the server.
  const [nowTime] = useState(() => parisTime(new Date()));
  const today = todayInParis();
  const isOpen = (date: string) => calendar !== null && weekOf(date, calendar) !== null;

  const days = Array.from({ length: MAX_WEEKS * 7 }, (_, offset) =>
    addDays(mondayOf(today), offset),
  ).filter((date) => date >= today && isOpen(date));

  const slots = days.flatMap((date) =>
    startPeriods({
      periods: school.periods.filter((period) => period.dayOfWeek === dayOfWeek(date)),
      count: periodCount,
      lessons: (lessons.data ?? []).filter((lesson) => lesson.date === date),
      nowTime: date === today ? nowTime : null,
    }).map((start) => ({
      date,
      periodNumber: start.number,
      startsAt: parisInstant(date, start.startsAt).toISOString(),
      endsAt: parisInstant(date, start.endsAt).toISOString(),
    })),
  );

  const dates = picked === null ? [] : weeklyDates(picked.date, weeks, isOpen);

  return (
    <div className="flex flex-col gap-5">
      <Field>
        <FieldLabel>Durée</FieldLabel>
        <Segmented
          label="Durée"
          onChange={(count) => onPeriodCountChange(Number(count))}
          options={DURATIONS}
          value={DURATIONS.find((duration) => duration.value === String(periodCount))?.value ?? "1"}
        />
      </Field>
      <div className="flex flex-col gap-2">
        {lessons.isPending ? (
          <LoadingRows count={3} />
        ) : slots.length === 0 ? (
          <EmptyState
            description="Aucune heure libre dans les semaines à venir pour cette durée. Essayez plus court."
            icon={CalendarXIcon}
            title="Pas de créneau libre"
          />
        ) : (
          <SlotPicker
            isSingle
            maxWeeks={MAX_WEEKS}
            onChange={(next) => onPickedChange(parseSlotKeys(next)[0] ?? null)}
            selected={new Set(picked ? [slotKey(picked)] : [])}
            slots={slots}
            calendar={calendar}
          />
        )}
        {error && (
          <p className="text-destructive-foreground text-sm" role="alert">
            {error}
          </p>
        )}
      </div>
      <Field>
        <FieldLabel>Répéter</FieldLabel>
        <ChoiceSelect
          ariaLabel="Répéter"
          onChange={(next) => onWeeksChange(Number(next))}
          options={WEEKS_OPTIONS}
          placeholder="Une seule fois"
          value={String(weeks)}
        />
        {weeks > 1 && dates.length > 0 && (
          <p className="text-muted-foreground text-sm" role="status">
            {dates.length} séances, vacances sautées :{" "}
            {dates.map((date) => formatShortDay(date)).join(", ")}.
          </p>
        )}
      </Field>
    </div>
  );
}
