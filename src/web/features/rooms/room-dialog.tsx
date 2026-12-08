import { useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { roomSchema } from "@/shared/rooms";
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
import { Field, FieldDescription, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { Label } from "@/web/lib/ui/label";

import type { RoomDraft } from "./room-queries";

const EMPTY_ROOM = {
  name: "",
  capacity: 30,
  directions: "",
  isOpenToAll: true,
  isDefault: false,
  active: true,
} satisfies RoomDraft;

type RoomDialogProps = {
  title: string;
  submitLabel: string;
  trigger: ReactElement;
  triggerLabel: ReactNode;
  initial?: RoomDraft;
  onSave: (draft: RoomDraft) => void;
  /** Shown on the left of the footer when editing: a DeleteButton. */
  deleteAction?: ReactNode;
};

export function RoomDialog({
  title,
  submitLabel,
  trigger,
  triggerLabel,
  initial = EMPTY_ROOM,
  onSave,
  deleteAction,
}: RoomDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<RoomDraft>(initial);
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

            const parsed = roomSchema.safeParse(draft);

            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Vérifiez le nom et la capacité.");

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
              <Field>
                <FieldLabel>Nom</FieldLabel>
                <Input
                  autoFocus
                  maxLength={60}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  placeholder="Salle d’étude"
                  value={draft.name}
                />
              </Field>
              <Field>
                <FieldLabel>Places</FieldLabel>
                <Input
                  inputMode="numeric"
                  min={1}
                  onChange={(event) => setDraft({ ...draft, capacity: Number(event.target.value) })}
                  type="number"
                  value={draft.capacity}
                />
              </Field>
            </div>
            <Field>
              <FieldLabel>Où la trouver</FieldLabel>
              <Input
                maxLength={120}
                onChange={(event) => setDraft({ ...draft, directions: event.target.value })}
                placeholder="Bâtiment B, 2e étage"
                value={draft.directions}
              />
              <FieldDescription>Les élèves le voient sur la page de leur séance.</FieldDescription>
            </Field>
            {error && (
              <p className="text-destructive-foreground text-xs" role="alert">
                {error}
              </p>
            )}
            <Field>
              <Label className="flex items-center gap-2 font-normal">
                <Checkbox
                  checked={draft.isOpenToAll}
                  onCheckedChange={(checked) => setDraft({ ...draft, isOpenToAll: checked })}
                />
                Ouverte à tous les tuteurs
              </Label>
              <FieldDescription>
                Sinon, seuls les tuteurs choisis sur la fiche de la salle peuvent la proposer.
              </FieldDescription>
            </Field>
            <Field>
              <Label className="flex items-center gap-2 font-normal">
                <Checkbox
                  checked={draft.isDefault}
                  onCheckedChange={(checked) => setDraft({ ...draft, isDefault: checked })}
                />
                Salle par défaut
              </Label>
              <FieldDescription>
                Reçoit les séances dont le tuteur n’a pas choisi de salle. Une seule à la fois.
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
