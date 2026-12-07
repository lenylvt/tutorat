import { Link } from "@tanstack/react-router";
import { ChevronRightIcon } from "lucide-react";

import { Badge } from "@/web/lib/ui/badge";

type RoomRowProps = {
  room: { id: string; name: string; capacity: number; isOpenToAll: boolean; isDefault: boolean };
  openingCount: number;
};

/** One room: its name, then seats, open hours and who may offer it. */
export function RoomRow({ room, openingCount }: RoomRowProps) {
  return (
    <Link
      className="flex min-h-14 items-center gap-3 px-4 py-2.5 outline-none hover:bg-accent/50 focus-visible:bg-accent/50"
      params={{ roomId: room.id }}
      to="/equipe/salles/$roomId"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{room.name}</span>
        <span className="truncate text-muted-foreground text-sm tabular-nums">
          {room.capacity} places ·{" "}
          {openingCount === 0
            ? "aucun créneau ouvert"
            : `${openingCount} créneau${openingCount > 1 ? "x" : ""} ouvert${openingCount > 1 ? "s" : ""}`}{" "}
          · {room.isOpenToAll ? "tous les tuteurs" : "tuteurs choisis"}
        </span>
      </span>
      {room.isDefault && <Badge variant="info">Par défaut</Badge>}
      {openingCount === 0 && <Badge variant="secondary">Sans créneau</Badge>}
      <ChevronRightIcon aria-hidden="true" className="size-4 text-muted-foreground" />
    </Link>
  );
}
