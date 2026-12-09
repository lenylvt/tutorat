import { useState } from "react";
import type { z } from "zod";

import { fileEditSchema } from "@/shared/files";
import { useSchool } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { PencilIcon } from "@/web/lib/icons";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";
import { Button } from "@/web/lib/ui/button";
import {
  Dialog,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@/web/lib/ui/dialog";
import { Field, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";

import { libraryQuery } from "./files-query";
import type { LibraryFile } from "./files-query";

type FileEdit = z.infer<typeof fileEditSchema>;

const NO_SUBJECT = "none";

/** The file's name and subject, as its owner (or the team acting for them) wants them. */
export function RenameFileDialog({ file }: { file: LibraryFile }) {
  const school = useSchool();
  const [isOpen, setOpen] = useState(false);
  const [draft, setDraft] = useState<FileEdit>({ name: file.name, subjectId: file.subjectId });
  const [error, setError] = useState<string | null>(null);

  const save = useOptimisticMutation({
    queryKey: libraryQuery.queryKey,
    mutationFn: async (edit: FileEdit) =>
      call(api.api.files[":id"].$patch({ param: { id: file.id }, json: edit })),
    apply: (library, edit) =>
      library.map((candidate) =>
        candidate.id === file.id
          ? {
              ...candidate,
              ...edit,
              subjectName:
                school.subjects.find((subject) => subject.id === edit.subjectId)?.name ??
                candidate.subjectName,
            }
          : candidate,
      ),
    invalidate: [libraryQuery.queryKey],
  });

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          setDraft({ name: file.name, subjectId: file.subjectId });

          setError(null);
        }
      }}
      open={isOpen}
    >
      <DialogTrigger
        render={<Button aria-label={`Renommer ${file.name}`} size="icon" variant="ghost" />}
      >
        <PencilIcon aria-hidden="true" />
      </DialogTrigger>
      <DialogPopup>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();

            const parsed = fileEditSchema.safeParse(draft);

            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Nom invalide.");

              return;
            }

            setOpen(false);

            save.mutate(parsed.data);
          }}
        >
          <DialogHeader>
            <DialogTitle>Modifier le fichier</DialogTitle>
          </DialogHeader>
          <DialogPanel className="flex flex-col gap-4">
            <Field>
              <FieldLabel>Nom</FieldLabel>
              <Input
                className="pointer-coarse:text-[16px]"
                maxLength={200}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                value={draft.name}
              />
            </Field>
            <Field>
              <FieldLabel>Matière</FieldLabel>
              <ChoiceCombobox
                ariaLabel="Matière"
                onChange={(subjectId) =>
                  setDraft({ ...draft, subjectId: subjectId === NO_SUBJECT ? null : subjectId })
                }
                options={[
                  { value: NO_SUBJECT, label: "Aucune" },
                  ...school.subjects.map((subject) => ({ value: subject.id, label: subject.name })),
                ]}
                placeholder="Aucune"
                value={draft.subjectId ?? NO_SUBJECT}
              />
            </Field>
            {error && <p className="text-destructive-foreground text-sm">{error}</p>}
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>Fermer</DialogClose>
            <Button type="submit">Enregistrer le fichier</Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
