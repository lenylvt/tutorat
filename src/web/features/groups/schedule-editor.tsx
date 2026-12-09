import { PlusIcon, XIcon } from "@/web/lib/icons";
import type { z } from "zod";

import { formatClock } from "@/shared/calendar/format-day";
import type { groupScheduleSchema } from "@/shared/groups";
import { useSchool, useSession } from "@/web/features/session";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { Button } from "@/web/lib/ui/button";

import { WEEK_RULE_OPTIONS } from "./week-rule-labels";

export type GroupSchedule = z.infer<typeof groupScheduleSchema>;

const DAY_OPTIONS = [
  { value: "1", label: "Lundi" },
  { value: "2", label: "Mardi" },
  { value: "3", label: "Mercredi" },
  { value: "4", label: "Jeudi" },
  { value: "5", label: "Vendredi" },
  { value: "6", label: "Samedi" },
] as const;

const STUDY_ROOM = "study";

type ScheduleEditorProps = {
  schedules: ReadonlyArray<GroupSchedule>;
  onChange: (schedules: Array<GroupSchedule>) => void;
};

/** The recurrence: day, period, week A, B or both, and the room to book if free. */
export function ScheduleEditor({ schedules, onChange }: ScheduleEditorProps) {
  const school = useSchool();
  const { features } = useSession();
  const days = new Set(school.periods.map((period) => period.dayOfWeek));

  function update(index: number, change: Partial<GroupSchedule>) {
    onChange(
      schedules.map((schedule, position) =>
        position === index ? { ...schedule, ...change } : schedule,
      ),
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {schedules.map((schedule, index) => (
        <div
          className="grid grid-cols-2 gap-2 rounded-xl border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
          key={index}
        >
          <ChoiceSelect
            ariaLabel="Jour"
            onChange={(day) => update(index, { dayOfWeek: Number(day) })}
            options={DAY_OPTIONS.filter((day) => days.has(Number(day.value)))}
            placeholder="Jour"
            value={String(schedule.dayOfWeek)}
          />
          <ChoiceSelect
            ariaLabel="Créneau"
            onChange={(period) => update(index, { periodNumber: Number(period) })}
            options={school.periods
              .filter((period) => period.dayOfWeek === schedule.dayOfWeek)
              .map((period) => ({
                value: String(period.number),
                label: `${formatClock(period.startsAt)} – ${formatClock(period.endsAt)}`,
              }))}
            placeholder="Créneau"
            value={String(schedule.periodNumber)}
          />
          <ChoiceSelect
            ariaLabel="Semaine"
            onChange={(week) => update(index, { week })}
            options={WEEK_RULE_OPTIONS}
            placeholder="Semaine"
            value={schedule.week}
          />
          <Button
            aria-label="Retirer ce créneau"
            className="justify-self-end"
            onClick={() => onChange(schedules.filter((_, position) => position !== index))}
            size="icon"
            variant="ghost"
          >
            <XIcon aria-hidden="true" />
          </Button>
          {features.rooms && (
            <ChoiceCombobox
              ariaLabel="Salle"
              className="col-span-full"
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
        </div>
      ))}
      <Button
        className="self-start max-sm:self-stretch"
        onClick={() =>
          onChange([
            ...schedules,
            {
              dayOfWeek: 1,
              periodNumber: school.periods.find((period) => period.dayOfWeek === 1)?.number ?? 1,
              week: "both",
              roomId: null,
            },
          ])
        }
        variant="outline"
      >
        <PlusIcon aria-hidden="true" />
        Ajouter un créneau
      </Button>
    </div>
  );
}
