import { useState } from "react";

import { formatClock } from "@/shared/calendar/format-day";

import { LessonLink } from "@/web/features/links";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { Button } from "@/web/lib/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/web/lib/ui/dialog";
import { Field, FieldLabel } from "@/web/lib/ui/field";

import type { RoomPlanning } from "./room-queries";
import type { Placement } from "./use-move-lesson";

type MoveDialogProps = {
  lesson: RoomPlanning["lessons"][number] | null;
  planning: RoomPlanning;
  onClose: () => void;
  onMove: (placement: Placement) => void;
};

/** The keyboard and touch way to move a lesson: the same placement as a drag and drop. */
export function MoveDialog({ lesson, planning, onClose, onMove }: MoveDialogProps) {
  const [roomId, setRoomId] = useState<string | null>(null);
  const [periodNumber, setPeriodNumber] = useState<string | null>(null);
  const chosenRoom = roomId ?? lesson?.roomId ?? null;
  const chosenPeriod = periodNumber ?? (lesson ? String(lesson.periodNumber) : null);

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          setRoomId(null);

          setPeriodNumber(null);

          onClose();
        }
      }}
      open={lesson !== null}
    >
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>Déplacer la séance</DialogTitle>
          {lesson && (
            <DialogDescription>
              <LessonLink
                id={lesson.id}
              >{`${lesson.subjectName} · ${lesson.chapterTitle ?? lesson.groupName ?? ""}`}</LessonLink>{" "}
              avec {lesson.tutor.name}. Le tuteur et les élèves sont prévenus.
            </DialogDescription>
          )}
        </DialogHeader>
        <DialogPanel className="flex flex-col gap-4">
          <Field>
            <FieldLabel>Salle</FieldLabel>
            <ChoiceCombobox
              ariaLabel="Salle"
              onChange={setRoomId}
              options={planning.rooms.map((room) => ({
                value: room.id,
                label: `${room.name} (${room.capacity} places)`,
              }))}
              placeholder="Choisir une salle"
              value={chosenRoom}
            />
          </Field>
          <Field>
            <FieldLabel>Heure</FieldLabel>
            <ChoiceSelect
              onChange={setPeriodNumber}
              options={planning.periods.map((period) => ({
                value: String(period.number),
                label: `${formatClock(period.startsAt)} – ${formatClock(period.endsAt)}`,
              }))}
              placeholder="Choisir une heure"
              value={chosenPeriod}
            />
          </Field>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Annuler</DialogClose>
          <DialogClose
            disabled={chosenRoom === null || chosenPeriod === null}
            onClick={() => {
              if (lesson && chosenRoom !== null && chosenPeriod !== null) {
                onMove({
                  lessonId: lesson.id,
                  roomId: chosenRoom,
                  periodNumber: Number(chosenPeriod),
                });
              }
            }}
            render={<Button />}
          >
            Déplacer
          </DialogClose>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
