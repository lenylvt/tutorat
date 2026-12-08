import { useQuery } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { Field, FieldDescription, FieldLabel } from "@/web/lib/ui/field";

type RoomChoiceProps = {
  slot: { date: string; periodNumber: number };
  periodCount: 1 | 2;
  students: number;
  value: string | null;
  onChange: (roomId: string | null) => void;
};

const DEFAULT_ROOM = "default";

/** Free rooms the tutor may use, big enough; the default room is always offered. */
export function RoomChoice({ slot, periodCount, students, value, onChange }: RoomChoiceProps) {
  const rooms = useQuery({
    queryKey: ["requests", "rooms", slot.date, slot.periodNumber, periodCount, students],
    queryFn: async () =>
      call(
        api.api.requests.rooms.$get({
          query: {
            date: slot.date,
            periodNumber: String(slot.periodNumber),
            periodCount: String(periodCount),
            students: String(students),
          },
        }),
      ),
  });

  const choices = rooms.data?.filter((room) => !room.isDefault) ?? [];

  if (choices.length === 0) {
    return null;
  }

  return (
    <Field>
      <FieldLabel>Salle</FieldLabel>
      <ChoiceCombobox
        ariaLabel="Salle"
        onChange={(next) => onChange(next === DEFAULT_ROOM ? null : next)}
        options={[
          {
            value: DEFAULT_ROOM,
            label: rooms.data?.find((room) => room.isDefault)?.name ?? "Salle d’études",
          },
          ...choices.map((room) => ({
            value: room.id,
            label: `${room.name} · ${room.seatsLeft} places`,
          })),
        ]}
        placeholder="Salle d’études"
        value={value ?? DEFAULT_ROOM}
      />
      <FieldDescription>Sans choix, la séance a lieu en salle d’études.</FieldDescription>
    </Field>
  );
}
