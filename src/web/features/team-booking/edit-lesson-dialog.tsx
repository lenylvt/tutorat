import { useState } from "react";
import type { z } from "zod";

import { lessonEditSchema } from "@/shared/team/lesson-edits";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { PencilIcon } from "@/web/lib/icons";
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
  DialogTrigger,
} from "@/web/lib/ui/dialog";
import { Spinner } from "@/web/lib/ui/spinner";

import { BookingWarnings } from "./booking-warnings";
import { ChapterField } from "./chapter-field";
import { LessonSlotFields } from "./lesson-slot-fields";
import type { SlotDraft } from "./lesson-slot-fields";
import { PersonField } from "./person-field";
import type { PickedPerson } from "./picked-person";
import type { TeamLesson } from "./team-lesson";
import { useTeamChange } from "./use-team-change";

type LessonEdit = z.infer<typeof lessonEditSchema>;

type Draft = { tutor: PickedPerson | null; chapterId: string | null; slot: SlotDraft };

function draftOf(lesson: TeamLesson) {
  const draft: Draft = {
    tutor: lesson.tutor,
    chapterId: lesson.chapterId,
    slot: {
      date: lesson.date,
      periodNumber: lesson.periodNumber,
      periodCount: lesson.periodCount === 2 ? 2 : 1,
      roomId: lesson.roomId,
    },
  };

  return draft;
}

/** Another tutor, chapter, day, period, length or room: only what changed is sent. */
export function EditLessonDialog({ lesson }: { lesson: TeamLesson }) {
  const [isOpen, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => draftOf(lesson));
  const [error, setError] = useState<string | null>(null);

  const save = useTeamChange(
    [["lessons", lesson.id]],
    async (edit: LessonEdit) =>
      call(api.api.team.lessons[":id"].$patch({ param: { id: lesson.id }, json: edit })),
    () => {
      setOpen(false);

      toastSuccess("Séance modifiée", "Le tuteur et les élèves sont prévenus.");
    },
  );

  function changes() {
    const { tutor, chapterId, slot } = draft;
    const edit: LessonEdit = {};

    if (tutor && tutor.id !== lesson.tutor.id) {
      edit.tutorId = tutor.id;
    }

    if (chapterId && chapterId !== lesson.chapterId) {
      edit.chapterId = chapterId;
    }

    if (slot.date !== lesson.date) {
      edit.date = slot.date;
    }

    if (slot.periodNumber !== null && slot.periodNumber !== lesson.periodNumber) {
      edit.periodNumber = slot.periodNumber;
    }

    if (slot.periodCount !== lesson.periodCount) {
      edit.periodCount = slot.periodCount;
    }

    if (slot.roomId !== lesson.roomId) {
      edit.roomId = slot.roomId;
    }

    return edit;
  }

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          setDraft(draftOf(lesson));

          setError(null);
        }
      }}
      open={isOpen}
    >
      <DialogTrigger render={<Button variant="outline" />}>
        <PencilIcon aria-hidden="true" />
        Modifier la séance
      </DialogTrigger>
      <DialogPopup className="sm:max-w-xl">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();

            if (draft.tutor === null) {
              setError("Choisissez un tuteur ou un prof.");

              return;
            }

            if (draft.slot.periodNumber === null) {
              setError("Choisissez une heure.");

              return;
            }

            const parsed = lessonEditSchema.safeParse(changes());

            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Modification invalide.");

              return;
            }

            if (Object.keys(parsed.data).length === 0) {
              setOpen(false);

              return;
            }

            setError(null);

            save.mutate(parsed.data);
          }}
        >
          <DialogHeader>
            <DialogTitle>Modifier la séance</DialogTitle>
            <DialogDescription>
              Une personne déjà en séance à ce moment-là bloque le changement ; les dispos, non.
            </DialogDescription>
          </DialogHeader>
          <DialogPanel className="flex flex-col gap-4">
            <PersonField
              label="Tuteur ou prof"
              onChange={(tutor) => setDraft({ ...draft, tutor })}
              role="tutor"
              value={draft.tutor}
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
                      studentIds: [],
                      date: draft.slot.date,
                      periodNumber: draft.slot.periodNumber,
                      periodCount: draft.slot.periodCount,
                      roomId: draft.slot.roomId,
                      lessonId: lesson.id,
                      requestId: null,
                    }
                  : null
              }
            />
            {error && <p className="text-destructive-foreground text-sm">{error}</p>}
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>Fermer</DialogClose>
            <Button disabled={save.isPending} type="submit">
              {save.isPending && <Spinner aria-hidden="true" />}
              Enregistrer la séance
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
