import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { z } from "zod";

import { formatClock } from "@/shared/calendar/format-day";
import { weekOf } from "@/shared/calendar/school-week";
import { scheduleClash } from "@/shared/calendar/schedule-clash";
import type { groupScheduleSchema } from "@/shared/groups";
import { useSchool, useSession } from "@/web/features/session";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { Segmented } from "@/web/lib/controls/segmented";
import { ChoiceToggle, ToggleRow, ToggleRows } from "@/web/lib/controls/toggle-rows";
import { XIcon } from "@/web/lib/icons";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";

import { groupBusyQuery } from "../group-queries";
import { WEEK_RULE_OPTIONS, describeSchedule } from "../week-rule-labels";

export type GroupSchedule = z.infer<typeof groupScheduleSchema>;

type WeekRule = GroupSchedule["week"];

const DAY_NAMES = ["", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

const STUDY_ROOM = "study";

type ScheduleStepProps = {
  /** The group being edited, whose own lessons do not count as taken; null for a new one. */
  groupId: string | null;
  schedules: ReadonlyArray<GroupSchedule>;
  error: string | null;
  onChange: (schedules: Array<GroupSchedule>) => void;
};

const overlaps = (a: WeekRule, b: WeekRule) => a === "both" || b === "both" || a === b;

/**
 * The weeks first (every week, A or B), then the bell schedule one row per day: a tap adds or
 * removes that weekly period. Periods the tutor already teaches in those weeks are left out.
 * The periods chosen are listed under it, each with the room to book.
 */
export function ScheduleStep({ groupId, schedules, error, onChange }: ScheduleStepProps) {
  const school = useSchool();
  const { features } = useSession();
  const busy = useQuery(groupBusyQuery(groupId));
  const [week, setWeek] = useState<WeekRule>(schedules[0]?.week ?? "both");
  const calendar = school.year ? { ...school.year, holidays: school.holidays } : null;
  const weekLetterOf = (date: string) => (calendar ? weekOf(date, calendar) : null);

  const days = [...new Set(school.periods.map((period) => period.dayOfWeek))].toSorted(
    (a, b) => a - b,
  );

  function update(index: number, change: Partial<GroupSchedule>) {
    onChange(
      schedules.map((schedule, position) =>
        position === index ? { ...schedule, ...change } : schedule,
      ),
    );
  }

  function toggle(dayOfWeek: number, periodNumber: number, isOn: boolean) {
    const others = schedules.filter(
      (schedule) =>
        !(
          schedule.dayOfWeek === dayOfWeek &&
          schedule.periodNumber === periodNumber &&
          schedule.week === week
        ),
    );

    onChange(isOn ? [...others, { dayOfWeek, periodNumber, week, roomId: null }] : others);
  }

  return (
    <div className="flex flex-col gap-5">
      <Segmented label="Semaines" onChange={setWeek} options={WEEK_RULE_OPTIONS} value={week} />
      {busy.isPending && <LoadingRows count={3} />}
      {busy.isError && <ErrorState error={busy.error} onRetry={() => void busy.refetch()} />}
      {busy.data && (
        <ToggleRows>
          {days.map((dayOfWeek) => {
            const periods = school.periods.filter(
              (period) =>
                period.dayOfWeek === dayOfWeek &&
                scheduleClash(
                  { dayOfWeek, periodNumber: period.number, week },
                  busy.data,
                  weekLetterOf,
                ) === undefined &&
                // A period the group already has in other weeks is listed below, not offered twice.
                !schedules.some(
                  (schedule) =>
                    schedule.dayOfWeek === dayOfWeek &&
                    schedule.periodNumber === period.number &&
                    schedule.week !== week &&
                    overlaps(schedule.week, week),
                ),
            );

            if (periods.length === 0) {
              return null;
            }

            return (
              <ToggleRow key={dayOfWeek} title={DAY_NAMES[dayOfWeek] ?? ""}>
                {periods.map((period) => (
                  <ChoiceToggle
                    aria-label={`${DAY_NAMES[dayOfWeek] ?? ""}, ${formatClock(period.startsAt)} – ${formatClock(period.endsAt)}`}
                    key={period.number}
                    onPressedChange={(isOn) => toggle(dayOfWeek, period.number, isOn)}
                    pressed={schedules.some(
                      (schedule) =>
                        schedule.dayOfWeek === dayOfWeek &&
                        schedule.periodNumber === period.number &&
                        schedule.week === week,
                    )}
                  >
                    {formatClock(period.startsAt)}
                  </ChoiceToggle>
                ))}
              </ToggleRow>
            );
          })}
        </ToggleRows>
      )}
      {error && (
        <p className="text-destructive-foreground text-sm" role="alert">
          {error}
        </p>
      )}
      {schedules.length > 0 && (
        <ul aria-label="Créneaux choisis" className="flex flex-col divide-y rounded-xl border">
          {schedules.map((schedule, index) => (
            <li
              className="flex flex-wrap items-center gap-2 px-4 py-3"
              key={`${schedule.dayOfWeek}-${schedule.periodNumber}-${schedule.week}`}
            >
              <span className="min-w-0 flex-1">{describeSchedule(schedule, school.periods)}</span>
              {features.rooms && (
                <ChoiceSelect
                  ariaLabel="Salle"
                  className="max-sm:order-last max-sm:w-full sm:w-56"
                  onChange={(roomId) =>
                    update(index, { roomId: roomId === STUDY_ROOM ? null : roomId })
                  }
                  options={[
                    { value: STUDY_ROOM, label: "Salle d’études" },
                    ...school.rooms
                      .filter((room) => !room.isDefault)
                      .map((room) => ({
                        value: room.id,
                        label: `${room.name} · ${room.capacity} places`,
                      })),
                  ]}
                  placeholder="Salle d’études"
                  value={schedule.roomId ?? STUDY_ROOM}
                />
              )}
              <Button
                aria-label={`Retirer ${describeSchedule(schedule, school.periods)}`}
                onClick={() => onChange(schedules.filter((_, position) => position !== index))}
                size="icon"
                variant="ghost"
              >
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
