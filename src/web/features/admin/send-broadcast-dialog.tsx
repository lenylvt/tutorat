import { useState } from "react";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/web/lib/ui/alert-dialog";
import { Button } from "@/web/lib/ui/button";

type SendBroadcastDialogProps = {
  count: number | null;
  isPending: boolean;
  /** Checks the form; false keeps the dialog closed. */
  onOpen: () => boolean;
  onConfirm: () => void;
};

/** A notification cannot be taken back: the count is confirmed before it leaves. */
export function SendBroadcastDialog({
  count,
  isPending,
  onOpen,
  onConfirm,
}: SendBroadcastDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const people = count === null ? "les destinataires" : `${count} personne${count > 1 ? "s" : ""}`;

  return (
    <>
      <Button className="self-start" disabled={isPending} onClick={() => setIsOpen(onOpen())}>
        {isPending ? "Envoi…" : "Envoyer"}
      </Button>
      <AlertDialog onOpenChange={setIsOpen} open={isOpen}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>Envoyer à {people} ?</AlertDialogTitle>
            <AlertDialogDescription>
              La notification part tout de suite et ne peut pas être retirée.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="ghost" />}>Annuler</AlertDialogClose>
            <AlertDialogClose disabled={count === 0} onClick={onConfirm} render={<Button />}>
              Envoyer à {people}
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </>
  );
}
