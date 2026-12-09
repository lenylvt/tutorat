import { useQuery } from "@tanstack/react-query";

import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { formatCountOf } from "@/web/lib/format";
import { Field, FieldDescription, FieldLabel } from "@/web/lib/ui/field";
import { Label } from "@/web/lib/ui/label";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/web/lib/ui/number-field";

import { openHourRoomsQuery } from "../open-hours-queries";

export const MAX_PLACES = 60;

const NO_ROOM = "aucune";

type RoomStepProps = {
  /** False when the lycée does not plan rooms: the step only asks for places. */
  hasRooms: boolean;
  slot: { date: string; periodNumber: number; periodCount: number };
  roomId: string | null;
  capacity: number;
  /** The room and the places it caps them to, in one change so they never disagree. */
  onRoomChange: (roomId: string | null, maxPlaces: number) => void;
  onCapacityChange: (capacity: number) => void;
};

/** Where the session takes place, if the lycée plans rooms, and how many students may join. */
export function RoomStep({
  hasRooms,
  slot,
  roomId,
  capacity,
  onRoomChange,
  onCapacityChange,
}: RoomStepProps) {
  const rooms = useQuery({ ...openHourRoomsQuery(slot), enabled: hasRooms });
  // A full room cannot take the session: it is left out, not shown greyed.
  const open = (rooms.data ?? []).filter((room) => room.seatsLeft > 0);
  const room = open.find((candidate) => candidate.id === roomId);
  const maxPlaces = room ? room.seatsLeft : MAX_PLACES;

  return (
    <div className="flex flex-col gap-5">
      {hasRooms && (
        <Field>
          <FieldLabel>Salle</FieldLabel>
          <ChoiceSelect
            ariaLabel="Salle"
            isDisabled={rooms.isPending}
            onChange={(next) => {
              const chosen = open.find((candidate) => candidate.id === next);

              onRoomChange(chosen?.id ?? null, chosen?.seatsLeft ?? MAX_PLACES);
            }}
            options={[
              { value: NO_ROOM, label: "Sans salle" },
              ...open.map((candidate) => ({
                value: candidate.id,
                label: `${candidate.name} · ${formatCountOf(candidate.seatsLeft, "place libre", "places libres")}`,
              })),
            ]}
            placeholder={rooms.isPending ? "Recherche des salles…" : "Sans salle"}
            value={room?.id ?? NO_ROOM}
          />
          <FieldDescription>
            {rooms.isError
              ? "Les salles n’ont pas pu être chargées : la séance sera sans salle."
              : open.length === 0 && rooms.data
                ? "Aucune salle n’est ouverte pour vous sur ce créneau."
                : "Les salles ouvertes pour vous sur ce créneau."}
          </FieldDescription>
        </Field>
      )}
      <NumberField
        max={maxPlaces}
        min={1}
        onValueChange={(next) => onCapacityChange(next ?? 1)}
        value={capacity}
      >
        <Label>Places</Label>
        <NumberFieldGroup className="max-w-40">
          <NumberFieldDecrement aria-label="Une place de moins" />
          <NumberFieldInput />
          <NumberFieldIncrement aria-label="Une place de plus" />
        </NumberFieldGroup>
        <p className="text-muted-foreground text-sm">
          {room
            ? `Au plus ${formatCountOf(maxPlaces, "place")}, celles qui restent en ${room.name}.`
            : "Les inscriptions se ferment quand toutes les places sont prises."}
        </p>
      </NumberField>
    </div>
  );
}
