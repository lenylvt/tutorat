import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { z } from "zod";

import { teamLessonSchema } from "@/shared/team/lesson-edits";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { PlusIcon } from "@/web/lib/icons";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { todayInParis } from "@/web/lib/today";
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
  DialogTrigger,
} from "@/web/lib/ui/dialog";
import { Field, FieldLabel } from "@/web/lib/ui/field";
import { Spinner } from "@/web/lib/ui/spinner";
import { Textarea } from "@/web/lib/ui/textarea";

import { BookingWarnings } from "./booking-warnings";
import { ChapterField } from "./chapter-field";
import { LessonSlotFields } from "./lesson-slot-fields";
import type { SlotDraft } from "./lesson-slot-fields";
import { PeopleField } from "./people-field";
import { PersonField } from "./person-field";
import type { PickedPerson } from "./picked-person";

type Draft = {
  tutor: PickedPerson | null;
  students: Array<PickedPerson>;
  chapterId: string | null;
  slot: SlotDraft;
  message: string;
};

function emptyDraft(student: PickedPerson | undefined) {
  const draft: Draft = {
    tutor: null,
    students: student ? [student] : [],
    chapterId: null,
    slot: { date: todayInParis(), periodNumber: null, periodCount: 1, roomId: null },
    message: "",
  };

  return draft;
}

type PlanLessonDialogProps = {
  /** Opened from a student's file: already in the lesson. */
  student?: PickedPerson;
};

/**
 * A lesson planned by hand: tutor, students, chapter and time, no request needed. Everyone is told
 * as when a request is accepted; dispos and seat limits do not stop the team.
 */
export function PlanLessonDialog({ student }: PlanLessonDialogProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isOpen, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => emptyDraft(student));
  const [error, setError] = useState<string | null>(null);

  const plan = useMutation({
    mutationFn: async (lesson: z.infer<typeof teamLessonSchema>) =>
      call(api.api.team.lessons.$post({ json: lesson })),
    onSuccess: async ({ lessonId }) => {
      setOpen(false);

      toastSuccess("Séance prévue", "Le tuteur et les élèves sont prévenus.");

      await navigate({ to: "/seances/$lessonId", params: { lessonId } });
    },
    onError: (failure) => toastError(failure),
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["team"] }),
  });

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          setDraft(emptyDraft(student));

          setError(null);
        }
      }}
      open={isOpen}
    >
      <DialogTrigger render={<Button />}>
        <PlusIcon aria-hidden="true" />
        Nouvelle séance
      </DialogTrigger>
      <DialogPopup className="sm:max-w-xl">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();

            const parsed = teamLessonSchema.safeParse({
              tutorId: draft.tutor?.id ?? "",
              studentIds: draft.students.map((picked) => picked.id),
              chapterId: draft.chapterId ?? "",
              date: draft.slot.date,
              periodNumber: draft.slot.periodNumber ?? 0,
              periodCount: draft.slot.periodCount,
              roomId: draft.slot.roomId,
              message: draft.message,
            });

            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Séance incomplète.");

              return;
            }

            setError(null);

            plan.mutate(parsed.data);
          }}
        >
          <DialogHeader>
            <DialogTitle>Nouvelle séance</DialogTitle>
            <DialogDescription>
              Comme une demande acceptée : chacun est prévenu, et la séance a son chat.
            </DialogDescription>
          </DialogHeader>
          <DialogPanel className="flex flex-col gap-4">
            <PersonField
              label="Tuteur ou prof"
              onChange={(tutor) => setDraft({ ...draft, tutor })}
              role="tutor"
              value={draft.tutor}
            />
            <PeopleField
              label="Élèves"
              onChange={(students) => setDraft({ ...draft, students })}
              value={draft.students}
            />
            <ChapterField
              onChange={(chapterId) => setDraft({ ...draft, chapterId })}
              value={draft.chapterId}
            />
            <LessonSlotFields
              onChange={(slot) => setDraft({ ...draft, slot })}
              value={draft.slot}
            />
            <BookingWarnings
              booking={
                draft.tutor && draft.slot.periodNumber !== null && draft.slot.date !== ""
                  ? {
                      tutorId: draft.tutor.id,
                      studentIds: draft.students.map((picked) => picked.id),
                      date: draft.slot.date,
                      periodNumber: draft.slot.periodNumber,
                      periodCount: draft.slot.periodCount,
                      roomId: draft.slot.roomId,
                      lessonId: null,
                      requestId: null,
                    }
                  : null
              }
            />
            <Field>
              <FieldLabel>Message dans le chat de la séance (facultatif)</FieldLabel>
              <Textarea
                maxLength={1000}
                onChange={(event) => setDraft({ ...draft, message: event.target.value })}
                value={draft.message}
              />
            </Field>
            {error && <p className="text-destructive-foreground text-sm">{error}</p>}
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>Fermer</DialogClose>
            <Button disabled={plan.isPending} type="submit">
              {plan.isPending && <Spinner aria-hidden="true" />}
              Prévoir la séance
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
