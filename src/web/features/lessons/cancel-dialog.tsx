import { useState } from "react";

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
import { Textarea } from "@/web/lib/ui/textarea";

type CancelDialogProps = {
  title: string;
  description: string;
  triggerLabel: string;
  confirmLabel: string;
  onConfirm: (note: string) => void;
  /** Small inside a list row. */
  triggerSize?: "default" | "sm";
};

/** Cancel in one click, with an optional word: no delay, no reason required. */
export function CancelDialog({
  title,
  description,
  triggerLabel,
  confirmLabel,
  onConfirm,
  triggerSize = "default",
}: CancelDialogProps) {
  const [note, setNote] = useState("");

  return (
    <Dialog onOpenChange={() => setNote("")}>
      <DialogTrigger render={<Button size={triggerSize} variant="destructive-outline" />}>
        {triggerLabel}
      </DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <Field>
            <FieldLabel>Un mot (facultatif)</FieldLabel>
            <Textarea
              maxLength={500}
              onChange={(event) => setNote(event.target.value)}
              value={note}
            />
          </Field>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Retour</DialogClose>
          <DialogClose
            onClick={() => onConfirm(note.trim())}
            render={<Button variant="destructive" />}
          >
            {confirmLabel}
          </DialogClose>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
