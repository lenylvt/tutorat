import { Button } from "@/web/lib/ui/button";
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
import { Spinner } from "@/web/lib/ui/spinner";

import { useStopTutoring } from "./use-stop-tutoring";

// Confirmed: coming back may need the team's validation again.
export function StopTutoringButton() {
  const stop = useStopTutoring();

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            className="self-start max-sm:self-stretch"
            disabled={stop.isPending}
            variant="destructive-outline"
          />
        }
      >
        {stop.isPending && <Spinner aria-hidden="true" />}
        Arrêter le tutorat
      </AlertDialogTrigger>
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>Arrêter le tutorat ?</AlertDialogTitle>
          <AlertDialogDescription>
            Vous ne recevrez plus de demandes. Vos séances déjà prévues restent, et vos chapitres et
            dispos sont gardés si vous revenez.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="ghost" />}>Rester tuteur</AlertDialogClose>
          <AlertDialogClose onClick={() => stop.mutate()} render={<Button variant="destructive" />}>
            Arrêter le tutorat
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
