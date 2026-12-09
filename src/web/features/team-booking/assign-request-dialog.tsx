import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { z } from "zod";

import { requestAssignSchema } from "@/shared/team/request-edits";
import { useSchool } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { Segmented } from "@/web/lib/controls/segmented";
import { toastSuccess } from "@/web/lib/toast-error";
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
import { Spinner } from "@/web/lib/ui/spinner";

import { BookingWarnings } from "./booking-warnings";
import { DEFAULT_ROOM, LESSON_LENGTHS } from "./lesson-lengths";
import { PersonField } from "./person-field";
import type { PickedPerson } from "./picked-person";
import { slotLabel } from "./slot-label";
import type { TeamRequest } from "./team-request";
import { useTeamChange } from "./use-team-change";

type Assignment = z.infer<typeof requestAssignSchema>;

type AssignRequestDialogProps = {
  request: TeamRequest;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

/**
 * Hands a request to a tutor as if they had accepted it (a question: as if they had answered),
 * whatever their dispos, maximum or another tutor's exclusivity.
 */
export function AssignRequestDialog({ request, isOpen, onOpenChange }: AssignRequestDialogProps) {
  const school = useSchool();
  const navigate = useNavigate();

  // Mounted at each opening, so every opening starts from the request as it is.
  const [tutor, setTutor] = useState<PickedPerson | null>(() =>
    request.targetTutorId && request.targetTutorName
      ? { id: request.targetTutorId, name: request.targetTutorName }
      : null,
  );

  const [slotKey, setSlotKey] = useState<string | null>(null);
  const [periodCount, setPeriodCount] = useState<1 | 2>(1);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isLesson = request.kind === "lesson";

  const assign = useTeamChange(
    [["requests"]],
    async (assignment: Assignment) =>
      call(
        api.api.team.requests[":id"].assign.$post({ param: { id: request.id }, json: assignment }),
      ),
    (result) => {
      onOpenChange(false);

      toastSuccess("Demande attribuée", "Le tuteur et l’élève sont prévenus.");

      if (result.lessonId) {
        void navigate({ to: "/seances/$lessonId", params: { lessonId: result.lessonId } });
      } else if (result.conversationId) {
        void navigate({
          to: "/messages/$conversationId",
          params: { conversationId: result.conversationId },
        });
      }
    },
  );

  const slot = request.slots.find(
    (candidate) => `${candidate.date}:${candidate.periodNumber}` === slotKey,
  );

  return (
    <Dialog onOpenChange={onOpenChange} open={isOpen}>
      <DialogPopup>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();

            const parsed = requestAssignSchema.safeParse({
              tutorId: tutor?.id ?? "",
              slot: slot ?? null,
              periodCount,
              roomId,
            });

            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Attribution incomplète.");

              return;
            }

            if (isLesson && parsed.data.slot === null) {
              setError("Choisissez un créneau.");

              return;
            }

            setError(null);

            assign.mutate(parsed.data);
          }}
        >
          <DialogHeader>
            <DialogTitle>Attribuer la demande de {request.studentName}</DialogTitle>
            <DialogDescription>
              {isLesson
                ? "Comme si le tuteur l’avait acceptée : la séance est créée et chacun est prévenu."
                : "Comme si le tuteur avait répondu : le chat s’ouvre avec la question."}
            </DialogDescription>
          </DialogHeader>
          <DialogPanel className="flex flex-col gap-4">
            <PersonField label="Tuteur ou prof" onChange={setTutor} role="tutor" value={tutor} />
            {isLesson && (
              <>
                <Field>
                  <FieldLabel>Créneau</FieldLabel>
                  <ChoiceSelect
                    ariaLabel="Créneau"
                    onChange={setSlotKey}
                    options={request.slots.map((candidate) => ({
                      value: `${candidate.date}:${candidate.periodNumber}`,
                      label: slotLabel(school.periods, candidate),
                    }))}
                    placeholder="Choisir parmi ceux de l’élève"
                    value={slotKey}
                  />
                </Field>
                <Field>
                  <FieldLabel>Durée</FieldLabel>
                  <Segmented
                    label="Durée"
                    onChange={(length) => setPeriodCount(length === "2" ? 2 : 1)}
                    options={LESSON_LENGTHS}
                    value={periodCount === 2 ? "2" : "1"}
                  />
                </Field>
                <Field>
                  <FieldLabel>Salle</FieldLabel>
                  <ChoiceSelect
                    ariaLabel="Salle"
                    onChange={(next) => setRoomId(next === DEFAULT_ROOM ? null : next)}
                    options={[
                      { value: DEFAULT_ROOM, label: "Salle par défaut" },
                      ...school.rooms.map((room) => ({ value: room.id, label: room.name })),
                    ]}
                    placeholder="Salle par défaut"
                    value={roomId ?? DEFAULT_ROOM}
                  />
                </Field>
              </>
            )}
            <BookingWarnings
              booking={
                tutor && slot
                  ? {
                      tutorId: tutor.id,
                      studentIds: [request.studentId],
                      date: slot.date,
                      periodNumber: slot.periodNumber,
                      periodCount,
                      roomId,
                      lessonId: null,
                      requestId: request.id,
                    }
                  : null
              }
            />
            {error && <p className="text-destructive-foreground text-sm">{error}</p>}
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>Fermer</DialogClose>
            <Button disabled={assign.isPending} type="submit">
              {assign.isPending && <Spinner aria-hidden="true" />}
              Attribuer
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
