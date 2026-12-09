import { formatPeriod } from "@/shared/calendar/format-period";
import { dayOfWeek } from "@/shared/calendar/iso-date";
import { useSchool } from "@/web/features/session";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { Segmented } from "@/web/lib/controls/segmented";
import { Field, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";

import { DEFAULT_ROOM, LESSON_LENGTHS } from "./lesson-lengths";

export type SlotDraft = {
  date: string;
  periodNumber: number | null;
  periodCount: 1 | 2;
  roomId: string | null;
};

type LessonSlotFieldsProps = {
  value: SlotDraft;
  onChange: (next: SlotDraft) => void;
  /** Hidden where the room is picked elsewhere (the room planning) or kept as it is. */
  hasRoom?: boolean;
};

/** Day, period of the bell schedule, length and room of a lesson the team books. */
export function LessonSlotFields({ value, onChange, hasRoom = true }: LessonSlotFieldsProps) {
  const school = useSchool();

  const periods =
    value.date === ""
      ? []
      : school.periods.filter((period) => period.dayOfWeek === dayOfWeek(value.date));

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel>Jour</FieldLabel>
        <Input
          className="pointer-coarse:text-[16px]"
          onChange={(event) => onChange({ ...value, date: event.target.value, periodNumber: null })}
          type="date"
          value={value.date}
        />
      </Field>
      <Field>
        <FieldLabel>Heure</FieldLabel>
        <ChoiceSelect
          ariaLabel="Heure"
          isDisabled={periods.length === 0}
          onChange={(number) => onChange({ ...value, periodNumber: Number(number) })}
          options={periods.map((period) => ({
            value: String(period.number),
            label: formatPeriod(school.periods, period.number, period.dayOfWeek),
          }))}
          placeholder={value.date === "" ? "Choisissez d’abord le jour" : "Pas cours ce jour-là"}
          value={value.periodNumber === null ? null : String(value.periodNumber)}
        />
      </Field>
      <Field>
        <FieldLabel>Durée</FieldLabel>
        <Segmented
          label="Durée"
          onChange={(length) => onChange({ ...value, periodCount: length === "2" ? 2 : 1 })}
          options={LESSON_LENGTHS}
          value={value.periodCount === 2 ? "2" : "1"}
        />
      </Field>
      {hasRoom && (
        <Field>
          <FieldLabel>Salle</FieldLabel>
          <ChoiceSelect
            ariaLabel="Salle"
            onChange={(roomId) =>
              onChange({ ...value, roomId: roomId === DEFAULT_ROOM ? null : roomId })
            }
            options={[
              { value: DEFAULT_ROOM, label: "Salle par défaut" },
              ...school.rooms.map((room) => ({ value: room.id, label: room.name })),
            ]}
            placeholder="Salle par défaut"
            value={value.roomId ?? DEFAULT_ROOM}
          />
        </Field>
      )}
    </div>
  );
}
