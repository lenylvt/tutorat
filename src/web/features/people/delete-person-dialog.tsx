import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { identifiantOf } from "@/shared/auth";
import { api } from "@/web/lib/api";
import { call, errorMessage } from "@/web/lib/api-call";
import { toastSuccess } from "@/web/lib/toast-error";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogPopup,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogClose,
} from "@/web/lib/ui/alert-dialog";
import { Button } from "@/web/lib/ui/button";
import type { PersonFile } from "./people-queries";

export function DeletePersonDialog({ person }: { person: PersonFile["person"] }) {
  const client = useQueryClient();
  const navigate = useNavigate();

  const removal = useMutation({
    mutationFn: async () => call(api.api.team.people[":id"].$delete({ param: { id: person.id } })),
    onSuccess: async () => {
      toastSuccess("Compte supprimé");

      await navigate({ to: "/equipe/personnes", replace: true });

      client.removeQueries({ queryKey: ["team", "people", person.id] });

      await client.invalidateQueries({ queryKey: ["team"] });
    },
  });

  return (
    <AlertDialog
      onOpenChange={(open) => {
        if (open) {
          removal.reset();
        }
      }}
    >
      <AlertDialogTrigger render={<Button variant="destructive-outline" />}>
        Supprimer le compte
      </AlertDialogTrigger>
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>Supprimer le compte de {person.name} ?</AlertDialogTitle>
          <AlertDialogDescription>
            Le compte {identifiantOf(person.email)}, ses fichiers, ses demandes et ses groupes de
            tutorat seront supprimés définitivement. La personne sera déconnectée et retirée de la
            liste autorisée.
          </AlertDialogDescription>
          {removal.isError && (
            <p role="alert" className="text-destructive-foreground">
              {errorMessage(removal.error)}
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="ghost" disabled={removal.isPending} />}>
            Annuler
          </AlertDialogClose>
          <Button
            variant="destructive"
            disabled={removal.isPending}
            onClick={() => removal.mutate()}
          >
            {removal.isPending ? "Suppression…" : "Supprimer définitivement"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
