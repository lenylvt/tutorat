import { useState } from "react";

import { useSession, useViewer } from "@/web/features/session";
import { Segmented } from "@/web/lib/controls/segmented";
import { Button } from "@/web/lib/ui/button";
import { Checkbox } from "@/web/lib/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@/web/lib/ui/dialog";
import { Label } from "@/web/lib/ui/label";

import type { InboxCard } from "./inbox-query";
import { RoomChoice } from "./room-choice";
import { useAcceptRequests } from "./use-inbox-actions";

const DURATIONS = [
  { value: "1", label: "1 heure" },
  { value: "2", label: "2 heures" },
] as const;

/** Picks who to take (up to the tutor's maximum), the length and the room, then accepts. */
export function AcceptDialog({ card }: { card: InboxCard }) {
  const viewer = useViewer();
  const { features } = useSession();
  const accept = useAcceptRequests();
  const limit = Math.max(1, card.lessonId ? card.seatsLeft : viewer.maxStudents);

  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(card.requests.slice(0, limit).map((request) => request.id)),
  );

  const [duration, setDuration] = useState<"1" | "2">("1");
  const [roomId, setRoomId] = useState<string | null>(null);
  const count = card.requests.length;
  const triggerLabel = count > 1 ? `Accepter les ${Math.min(count, limit)}` : "Accepter";

  function toggle(id: string, isOn: boolean) {
    const next = new Set(selected);

    if (isOn) {
      next.add(id);
    } else {
      next.delete(id);
    }

    setSelected(next);
  }

  return (
    <Dialog>
      <DialogTrigger render={<Button />}>{triggerLabel}</DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>
            {card.lessonId ? "Ajouter à la séance prévue" : "Prévoir la séance"}
          </DialogTitle>
          <DialogDescription>
            {card.subjectName} · {card.chapterTitle}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex flex-col gap-5">
          {count > 1 && (
            <fieldset className="flex flex-col gap-1">
              <legend className="pb-1 font-medium">
                Élèves ({selected.size} sur {limit} au plus)
              </legend>
              {card.requests.map((request) => (
                <Label className="flex min-h-11 items-center gap-3 font-normal" key={request.id}>
                  <Checkbox
                    checked={selected.has(request.id)}
                    disabled={!selected.has(request.id) && selected.size >= limit}
                    onCheckedChange={(isOn) => toggle(request.id, isOn)}
                  />
                  {request.studentName}
                  {request.classCode && (
                    <span className="text-muted-foreground">({request.classCode})</span>
                  )}
                </Label>
              ))}
            </fieldset>
          )}
          {!card.lessonId && (
            <div className="flex flex-col gap-2">
              <Label>Durée</Label>
              <Segmented
                label="Durée"
                onChange={setDuration}
                options={DURATIONS}
                value={duration}
              />
            </div>
          )}
          {features.rooms && !card.lessonId && (
            <RoomChoice
              onChange={setRoomId}
              periodCount={duration === "2" ? 2 : 1}
              slot={{ date: card.date, periodNumber: card.periodNumber }}
              students={selected.size}
              value={roomId}
            />
          )}
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Retour</DialogClose>
          <DialogClose
            disabled={selected.size === 0}
            onClick={() =>
              accept.mutate({
                requestIds: [...selected],
                slot: { date: card.date, periodNumber: card.periodNumber },
                periodCount: duration === "2" ? 2 : 1,
                roomId,
                lessonId: card.lessonId,
              })
            }
            render={<Button />}
          >
            {selected.size === 0
              ? "Cochez un élève"
              : card.lessonId
                ? "Ajouter à la séance"
                : "Prévoir la séance"}
          </DialogClose>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
