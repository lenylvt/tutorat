import { useState } from "react";
import type { z } from "zod";

import { formatPeriod } from "@/shared/calendar/format-period";
import { dayOfWeek } from "@/shared/calendar/iso-date";
import { requestEditSchema } from "@/shared/team/request-edits";
import { useSchool } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { PlusIcon, XIcon } from "@/web/lib/icons";
import { toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import {
  Dialog,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/web/lib/ui/dialog";
import { Field, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { Spinner } from "@/web/lib/ui/spinner";
import { Textarea } from "@/web/lib/ui/textarea";

import { ChapterField } from "./chapter-field";
import { PersonField } from "./person-field";
import type { PickedPerson } from "./picked-person";
import { slotLabel } from "./slot-label";
import type { TeamRequest } from "./team-request";
import { useTeamChange } from "./use-team-change";

type RequestEdit = z.infer<typeof requestEditSchema>;

type Slot = { date: string; periodNumber: number };

function sameSlots(a: ReadonlyArray<Slot>, b: ReadonlyArray<Slot>) {
  return (
    a.length === b.length &&
    a.every(
      (slot, index) => slot.date === b[index]?.date && slot.periodNumber === b[index]?.periodNumber,
    )
  );
}

type EditRequestDialogProps = {
  request: TeamRequest;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

/** Chapter, message, chosen tutor and slots of an open request; the student is told. */
export function EditRequestDialog({ request, isOpen, onOpenChange }: EditRequestDialogProps) {
  const school = useSchool();
  // Mounted at each opening, so every opening starts from the request as it is.
  const [chapterId, setChapterId] = useState(request.chapterId);
  const [message, setMessage] = useState(request.message ?? "");

  const [target, setTarget] = useState<PickedPerson | null>(() =>
    request.targetTutorId && request.targetTutorName
      ? { id: request.targetTutorId, name: request.targetTutorName }
      : null,
  );

  const [slots, setSlots] = useState<Array<Slot>>(() => [...request.slots]);
  const [newDate, setNewDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const isLesson = request.kind === "lesson";

  const save = useTeamChange(
    [["requests"]],
    async (edit: RequestEdit) =>
      call(api.api.team.requests[":id"].$patch({ param: { id: request.id }, json: edit })),
    () => {
      onOpenChange(false);

      toastSuccess("Demande modifiée", `${request.studentName} est prévenu.`);
    },
  );

  const periods =
    newDate === ""
      ? []
      : school.periods.filter((period) => period.dayOfWeek === dayOfWeek(newDate));

  function changes() {
    const edit: RequestEdit = {};

    if (chapterId !== request.chapterId) {
      edit.chapterId = chapterId;
    }

    if (message.trim() !== (request.message ?? "")) {
      edit.message = message;
    }

    if ((target?.id ?? null) !== request.targetTutorId) {
      edit.targetTutorId = target?.id ?? null;
    }

    if (isLesson && !sameSlots(slots, request.slots)) {
      edit.slots = slots;
    }

    return edit;
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={isOpen}>
      <DialogPopup className="sm:max-w-xl">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();

            const parsed = requestEditSchema.safeParse(changes());

            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Modification invalide.");

              return;
            }

            if (Object.keys(parsed.data).length === 0) {
              onOpenChange(false);

              return;
            }

            setError(null);

            save.mutate(parsed.data);
          }}
        >
          <DialogHeader>
            <DialogTitle>Modifier la demande de {request.studentName}</DialogTitle>
          </DialogHeader>
          <DialogPanel className="flex flex-col gap-4">
            <ChapterField onChange={setChapterId} value={chapterId} />
            <PersonField
              label="Tuteur choisi (facultatif)"
              onChange={setTarget}
              role="tutor"
              value={target}
            />
            <Field>
              <FieldLabel>Message</FieldLabel>
              <Textarea
                maxLength={1000}
                onChange={(event) => setMessage(event.target.value)}
                value={message}
              />
            </Field>
            {isLesson && (
              <Field>
                <FieldLabel>Créneaux</FieldLabel>
                {slots.length > 0 && (
                  <ul className="w-full divide-y rounded-lg border">
                    {slots.map((slot) => (
                      <li
                        className="flex min-h-9 items-center justify-between gap-2 ps-3 pe-1"
                        key={`${slot.date}:${slot.periodNumber}`}
                      >
                        <span className="truncate tabular-nums">
                          {slotLabel(school.periods, slot)}
                        </span>
                        <Button
                          aria-label={`Retirer ${slotLabel(school.periods, slot)}`}
                          onClick={() => setSlots(slots.filter((candidate) => candidate !== slot))}
                          size="icon-sm"
                          variant="ghost"
                        >
                          <XIcon aria-hidden="true" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr]">
                  <Input
                    aria-label="Jour du créneau à ajouter"
                    className="pointer-coarse:text-[16px]"
                    onChange={(event) => setNewDate(event.target.value)}
                    type="date"
                    value={newDate}
                  />
                  <ChoiceSelect
                    ariaLabel="Heure du créneau à ajouter"
                    isDisabled={periods.length === 0}
                    onChange={(number) => {
                      const slot = { date: newDate, periodNumber: Number(number) };

                      if (
                        !slots.some(
                          (candidate) =>
                            candidate.date === slot.date &&
                            candidate.periodNumber === slot.periodNumber,
                        )
                      ) {
                        setSlots(
                          [...slots, slot].toSorted(
                            (a, b) =>
                              a.date.localeCompare(b.date) || a.periodNumber - b.periodNumber,
                          ),
                        );
                      }
                    }}
                    options={periods.map((period) => ({
                      value: String(period.number),
                      label: formatPeriod(school.periods, period.number, period.dayOfWeek),
                    }))}
                    placeholder={
                      newDate === "" ? "Choisissez un jour pour ajouter" : "Ajouter cette heure"
                    }
                    value={null}
                  />
                </div>
                <p className="flex items-center gap-1 text-muted-foreground text-sm">
                  <PlusIcon aria-hidden="true" className="size-3.5" />
                  Choisir une heure l’ajoute à la liste.
                </p>
              </Field>
            )}
            {error && <p className="text-destructive-foreground text-sm">{error}</p>}
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>Fermer</DialogClose>
            <Button disabled={save.isPending} type="submit">
              {save.isPending && <Spinner aria-hidden="true" />}
              Enregistrer la demande
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
