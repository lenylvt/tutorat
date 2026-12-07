import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRightIcon, DoorOpenIcon, PlusIcon } from "lucide-react";

import { canAdminister } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { RoomDialog } from "./room-dialog";
import { roomsQuery, useRoomMutations } from "./room-queries";

export function RoomsPage() {
  const rooms = useQuery(roomsQuery);
  const canEdit = canAdminister(useViewer().roles);
  const { create } = useRoomMutations();

  const addRoom = canEdit && (
    <RoomDialog
      onSave={(draft) => create.mutate(draft)}
      submitLabel="Ajouter la salle"
      title="Nouvelle salle"
      trigger={<Button />}
      triggerLabel={
        <>
          <PlusIcon aria-hidden="true" />
          Ajouter une salle
        </>
      }
    />
  );

  return (
    <Page
      title="Salles"
      actions={addRoom}
      description="Les salles où les séances ont lieu, leurs créneaux d’ouverture et qui peut les proposer."
    >
      {rooms.isPending && <LoadingRows count={4} />}
      {rooms.isError && <ErrorState error={rooms.error} onRetry={() => void rooms.refetch()} />}
      {rooms.data && rooms.data.rooms.length === 0 && (
        <EmptyState
          action={addRoom}
          description="Ajoutez au moins la salle d’étude pour que les séances aient un lieu."
          icon={DoorOpenIcon}
          title="Aucune salle"
        />
      )}
      {rooms.data && rooms.data.rooms.length > 0 && (
        <Section
          isFlush
          title={`${rooms.data.rooms.length} salle${rooms.data.rooms.length > 1 ? "s" : ""}`}
        >
          {rooms.data.rooms.map((room) => {
            const openings = rooms.data.openings.filter(
              (opening) => opening.roomId === room.id,
            ).length;

            return (
              <Link
                className="flex min-h-11 items-center gap-3 px-4 py-3 outline-none hover:bg-accent/50 focus-visible:bg-accent/50"
                key={room.id}
                params={{ roomId: room.id }}
                to="/equipe/salles/$roomId"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={room.active ? "font-medium" : "text-muted-foreground"}>
                    {room.name}
                  </span>
                  <span className="text-muted-foreground text-sm tabular-nums">
                    {room.capacity} places ·{" "}
                    {openings === 0
                      ? "aucun créneau ouvert"
                      : `${openings} créneau${openings > 1 ? "x" : ""} ouvert${openings > 1 ? "s" : ""}`}{" "}
                    · {room.isOpenToAll ? "tous les tuteurs" : "tuteurs choisis"}
                  </span>
                </span>
                {room.isDefault && <Badge variant="info">Par défaut</Badge>}
                {!room.active && <Badge variant="secondary">Fermée</Badge>}
                <ChevronRightIcon aria-hidden="true" className="size-4 text-muted-foreground" />
              </Link>
            );
          })}
        </Section>
      )}
    </Page>
  );
}
