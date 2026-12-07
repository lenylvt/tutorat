import { useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { subjectSchema } from "@/shared/team/catalog";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { Button } from "@/web/lib/ui/button";
import { Checkbox } from "@/web/lib/ui/checkbox";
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
import { Label } from "@/web/lib/ui/label";

import type { SubjectDraft } from "./catalog-mutations";
import { TRACK_OPTIONS, fromTrackChoice, toTrackChoice } from "./track-options";

const EMPTY_SUBJECT = {
  name: "",
  track: null,
  isOrientation: false,
  active: true,
} satisfies SubjectDraft;

type SubjectDialogProps = {
  title: string;
  submitLabel: string;
  trigger: ReactElement;
  triggerLabel: ReactNode;
  initial?: SubjectDraft;
  onSave: (draft: SubjectDraft) => void;
  /** Shown on the left of the footer when editing: a DeleteButton. */
  deleteAction?: ReactNode;
};

/** One form for adding and renaming a subject: the draft resets each time it opens. */
export function SubjectDialog({
  title,
  submitLabel,
  trigger,
  triggerLabel,
  initial = EMPTY_SUBJECT,
  onSave,
  deleteAction,
}: SubjectDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<SubjectDraft>(initial);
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

            const parsed = subjectSchema.safeParse(draft);

            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Vérifiez le formulaire.");

              return;
            }

            onSave(parsed.data);

            setIsOpen(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <DialogPanel className="flex flex-col gap-4">
            <Field invalid={error !== null}>
              <FieldLabel>Nom</FieldLabel>
              <Input
                autoFocus
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                placeholder="Mathématiques"
                value={draft.name}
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
            <Label className="flex items-center gap-2 font-normal">
              <Checkbox
                checked={draft.isOrientation}
                onCheckedChange={(checked) => setDraft({ ...draft, isOrientation: checked })}
              />
              Matière d’orientation (aide aux choix, pas une matière enseignée)
            </Label>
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
