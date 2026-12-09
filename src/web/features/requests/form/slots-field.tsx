import { useQuery } from "@tanstack/react-query";
import { CalendarXIcon } from "@/web/lib/icons";

import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";

import { openSlotsQuery } from "../request-queries";
import { TutorSlotPicker } from "../tutor-slot-picker";

type SlotsFieldProps = {
  chapterId: string;
  /** The tutor asked by name: only their free slots are offered. */
  tutorId: string | null;
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
};

/** The open slots of a chapter, in the four states every data view has. */
export function SlotsField({ chapterId, tutorId, selected, onChange }: SlotsFieldProps) {
  const slots = useQuery(openSlotsQuery(chapterId));

  if (chapterId === "") {
    return <p className="text-muted-foreground">Choisissez d’abord un chapitre.</p>;
  }

  if (slots.isPending) {
    return <LoadingRows count={3} />;
  }

  if (slots.isError) {
    return <ErrorState error={slots.error} onRetry={() => void slots.refetch()} />;
  }

  const offered =
    tutorId === null ? slots.data : slots.data.filter((slot) => slot.tutorIds.includes(tutorId));

  if (offered.length === 0) {
    return (
      <EmptyState
        description={
          tutorId === null
            ? "Aucun tuteur n’est libre sur ce chapitre dans les quatre semaines. Écrivez à l’équipe dans le chat support."
            : "Ce tuteur n’est libre sur aucun créneau dans les quatre semaines. Choisissez « N’importe quel tuteur »."
        }
        icon={CalendarXIcon}
        title="Pas de créneau libre"
      />
    );
  }

  return <TutorSlotPicker onChange={onChange} selected={selected} slots={offered} />;
}
