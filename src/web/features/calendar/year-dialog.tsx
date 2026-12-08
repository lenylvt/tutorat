import { useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { schoolYearSchema } from "@/shared/team/calendar";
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

import type { YearDraft } from "./calendar-queries";

const EMPTY_YEAR = { label: "", startsOn: "", endsOn: "", firstWeekAOn: "" } satisfies YearDraft;

type YearDialogProps = {
  title: string;
  submitLabel: string;
  trigger: ReactElement;
  triggerLabel: ReactNode;
  initial?: YearDraft;
  onSave: (draft: YearDraft) => void;
  /** Shown on the left of the footer when editing: a DeleteButton. */
  deleteAction?: ReactNode;
};

export function YearDialog({
  title,
  submitLabel,
  trigger,
  triggerLabel,
  initial = EMPTY_YEAR,
  onSave,
  deleteAction,
}: YearDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<YearDraft>(initial);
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

            const parsed = schoolYearSchema.safeParse(draft);

            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Remplissez toutes les dates.");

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
            <Field>
              <FieldLabel>Nom</FieldLabel>
              <Input
                autoFocus
                maxLength={20}
                onChange={(event) => setDraft({ ...draft, label: event.target.value })}
                placeholder="2026-2027"
                value={draft.label}
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>Rentrée</FieldLabel>
                <Input
                  onChange={(event) => setDraft({ ...draft, startsOn: event.target.value })}
                  type="date"
                  value={draft.startsOn}
                />
              </Field>
              <Field>
                <FieldLabel>Fin des cours</FieldLabel>
                <Input
                  onChange={(event) => setDraft({ ...draft, endsOn: event.target.value })}
                  type="date"
                  value={draft.endsOn}
                />
              </Field>
            </div>
            <Field>
              <FieldLabel>Lundi de la première semaine A</FieldLabel>
              <Input
                onChange={(event) => setDraft({ ...draft, firstWeekAOn: event.target.value })}
                type="date"
                value={draft.firstWeekAOn}
              />
              <FieldDescription>
                Les semaines A et B alternent ensuite, vacances sautées.
              </FieldDescription>
            </Field>
            {error && (
              <p className="text-destructive-foreground text-xs" role="alert">
                {error}
              </p>
            )}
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
