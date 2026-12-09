import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { lessonContentEditSchema } from "@/shared/lessons";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { formatDateTime } from "@/web/lib/format";
import { PencilIcon, Trash2Icon } from "@/web/lib/icons";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/web/lib/ui/alert-dialog";
import { Button } from "@/web/lib/ui/button";
import { Spinner } from "@/web/lib/ui/spinner";
import { Textarea } from "@/web/lib/ui/textarea";

import { lessonQuery } from "../lesson-queries";

type Note = { id: string; authorId: string; authorName: string; body: string; createdAt: string };

type LessonNoteProps = {
  lessonId: string;
  note: Note;
  /** Its author or the team: they correct it in place or remove it. */
  canEdit: boolean;
};

/** One published note: read by everyone in the lesson, corrected or removed by who may. */
export function LessonNote({ lessonId, note, canEdit }: LessonNoteProps) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const param = { id: lessonId, contentId: note.id };

  const save = useMutation({
    mutationFn: async (body: string) =>
      call(api.api.lessons[":id"].contents[":contentId"].$patch({ param, json: { body } })),
    onSuccess: () => {
      setDraft(null);

      toastSuccess("Note corrigée");
    },
    onError: (failure) => toastError(failure),
    onSettled: async () => queryClient.invalidateQueries(lessonQuery(lessonId)),
  });

  const remove = useMutation({
    mutationFn: async () => call(api.api.lessons[":id"].contents[":contentId"].$delete({ param })),
    onSuccess: () => toastSuccess("Note supprimée"),
    onError: (failure) => toastError(failure),
    onSettled: async () => queryClient.invalidateQueries(lessonQuery(lessonId)),
  });

  if (draft !== null) {
    return (
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();

          const parsed = lessonContentEditSchema.safeParse({ body: draft });

          if (!parsed.success) {
            setError(parsed.error.issues[0]?.message ?? "Note invalide.");

            return;
          }

          setError(null);

          save.mutate(parsed.data.body);
        }}
      >
        <Textarea
          aria-label="Note de séance"
          className="pointer-coarse:text-[16px]"
          maxLength={5000}
          onChange={(event) => setDraft(event.target.value)}
          value={draft}
        />
        {error && <p className="text-destructive-foreground text-sm">{error}</p>}
        <div className="flex gap-2 max-sm:*:flex-1">
          <Button disabled={save.isPending} size="sm" type="submit">
            {save.isPending && <Spinner aria-hidden="true" />}
            Enregistrer la note
          </Button>
          <Button onClick={() => setDraft(null)} size="sm" variant="ghost">
            Annuler
          </Button>
        </div>
      </form>
    );
  }

  return (
    <article className="flex flex-col gap-1">
      <p className="whitespace-pre-wrap">{note.body}</p>
      <div className="flex flex-wrap items-center gap-1">
        <p className="text-muted-foreground text-sm">
          {note.authorName} · {formatDateTime(note.createdAt)}
        </p>
        {canEdit && (
          <>
            <Button onClick={() => setDraft(note.body)} size="sm" variant="ghost">
              <PencilIcon aria-hidden="true" />
              Corriger
            </Button>
            <AlertDialog>
              <AlertDialogTrigger render={<Button size="sm" variant="ghost" />}>
                <Trash2Icon aria-hidden="true" />
                Supprimer
              </AlertDialogTrigger>
              <AlertDialogPopup>
                <AlertDialogHeader>
                  <AlertDialogTitle>Supprimer cette note ?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Les élèves ne la verront plus. C’est définitif.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogClose render={<Button variant="ghost" />}>Garder</AlertDialogClose>
                  <AlertDialogClose
                    onClick={() => remove.mutate()}
                    render={<Button variant="destructive" />}
                  >
                    Supprimer la note
                  </AlertDialogClose>
                </AlertDialogFooter>
              </AlertDialogPopup>
            </AlertDialog>
          </>
        )}
      </div>
    </article>
  );
}
