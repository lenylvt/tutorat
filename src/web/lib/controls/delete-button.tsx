import { Trash2Icon } from "@/web/lib/icons";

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

type DeleteButtonProps = {
  /** What the button does, e.g. "Supprimer la matière". */
  label: string;
  /** The question in the confirmation, e.g. "Supprimer Mathématiques ?". */
  question: string;
  /** What goes with it, so the confirmation says exactly what cannot be undone. */
  consequence: string;
  onConfirm: () => void;
  className?: string;
  /** In a dense row: only the bin shows, the label stays its accessible name. */
  isIconOnly?: boolean;
};

/** A delete that cannot be undone, so it asks once before going ahead. */
export function DeleteButton({
  label,
  question,
  consequence,
  onConfirm,
  className,
  isIconOnly = false,
}: DeleteButtonProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          isIconOnly ? (
            <Button
              aria-label={label}
              className={className}
              size="icon"
              type="button"
              variant="ghost"
            />
          ) : (
            <Button className={className} type="button" variant="destructive-outline" />
          )
        }
      >
        <Trash2Icon aria-hidden="true" />
        {!isIconOnly && label}
      </AlertDialogTrigger>
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>{question}</AlertDialogTitle>
          <AlertDialogDescription>{consequence}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="ghost" />}>Annuler</AlertDialogClose>
          <AlertDialogClose onClick={onConfirm} render={<Button variant="destructive" />}>
            {label}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
