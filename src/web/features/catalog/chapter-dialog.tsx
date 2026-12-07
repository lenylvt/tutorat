import { useState } from "react";
import type { ReactElement, ReactNode } from "react";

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
import { Field, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";

import type { ChapterDraft } from "./catalog-mutations";
import { TRACK_OPTIONS, fromTrackChoice, toTrackChoice } from "./track-options";

type ChapterDialogProps = {
  title: string;
  submitLabel: string;
  trigger: ReactElement;
  triggerLabel: ReactNode;
  initial: ChapterDraft;
  onSave: (draft: ChapterDraft) => void;
  /** Shown on the left of the footer when editing: a DeleteButton. */
  deleteAction?: ReactNode;
};

/** Adds or renames a chapter of the subject and level on screen. */
export function ChapterDialog({
  title,
  submitLabel,
  trigger,
  triggerLabel,
  initial,
  onSave,
  deleteAction,
}: ChapterDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog
      onOpenChange={(open) => {
        setIsOpen(open);

        setDraft(initial);

        setError(null);
      }}
      open={isOpen}
    >
      <DialogTrigger render={trigger}>{triggerLabel}</DialogTrigger>
      <DialogPopup>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();

            const name = draft.title.trim();

            if (name === "") {
              setError("Donnez un titre.");

              return;
            }

            onSave({ ...draft, title: name });

            setIsOpen(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <DialogPanel className="flex flex-col gap-4">
            <Field invalid={error !== null}>
              <FieldLabel>Titre</FieldLabel>
              <Input
                autoFocus
                maxLength={160}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                placeholder="Second degré"
                value={draft.title}
              />
              {error && <FieldError match>{error}</FieldError>}
            </Field>
            <Field>
              <FieldLabel>Voie</FieldLabel>
              <ChoiceSelect
                onChange={(choice) => setDraft({ ...draft, track: fromTrackChoice(choice) })}
                options={TRACK_OPTIONS}
                placeholder="Voie"
                value={toTrackChoice(draft.track)}
              />
            </Field>
          </DialogPanel>
          <DialogFooter>
            {deleteAction}
            <DialogClose render={<Button variant="ghost" />}>Annuler</DialogClose>
            <Button type="submit">{submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
