import { useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { LEVEL_LABELS } from "@/shared/levels";
import { classSchema } from "@/shared/team/catalog";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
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
import { Field, FieldDescription, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";

import type { ClassDraft } from "./school-mutations";
import { TRACK_OPTIONS, fromTrackChoice, toTrackChoice } from "./track-options";

const LEVEL_OPTIONS = (["2nde", "1re", "tle"] as const).map((level) => ({
  value: level,
  label: LEVEL_LABELS[level],
}));

const EMPTY_CLASS = {
  name: "",
  code: "",
  level: "2nde",
  track: null,
  active: true,
} satisfies ClassDraft;

type ClassDialogProps = {
  title: string;
  submitLabel: string;
  trigger: ReactElement;
  triggerLabel: ReactNode;
  initial?: ClassDraft;
  onSave: (draft: ClassDraft) => void;
  /** Shown on the left of the footer when editing: a DeleteButton. */
  deleteAction?: ReactNode;
};

export function ClassDialog({
  title,
  submitLabel,
  trigger,
  triggerLabel,
  initial = EMPTY_CLASS,
  onSave,
  deleteAction,
}: ClassDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<ClassDraft>(initial);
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

            const parsed = classSchema.safeParse(draft);

            if (!parsed.success) {
              setError("Donnez un nom et un code à la classe.");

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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Field invalid={error !== null}>
                <FieldLabel>Nom</FieldLabel>
                <Input
                  autoFocus
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  placeholder="Seconde 4"
                  value={draft.name}
                />
              </Field>
              <Field invalid={error !== null}>
                <FieldLabel>Code</FieldLabel>
                <Input
                  maxLength={12}
                  onChange={(event) => setDraft({ ...draft, code: event.target.value })}
                  placeholder="2N4"
                  value={draft.code}
                />
              </Field>
            </div>
            {error && <p className="text-destructive-foreground text-xs">{error}</p>}
            <Field>
              <FieldLabel>Niveau</FieldLabel>
              <ChoiceSelect
                onChange={(level) => setDraft({ ...draft, level })}
                options={LEVEL_OPTIONS}
                placeholder="Niveau"
                value={draft.level === "alumni" ? null : draft.level}
              />
            </Field>
            <Field>
              <FieldLabel>Voie</FieldLabel>
              <ChoiceSelect
                onChange={(choice) => setDraft({ ...draft, track: fromTrackChoice(choice) })}
                options={TRACK_OPTIONS}
                placeholder="Voie"
                value={toTrackChoice(draft.track)}
              />
              <FieldDescription>
                Sert à proposer les bons chapitres aux élèves de cette classe.
              </FieldDescription>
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
