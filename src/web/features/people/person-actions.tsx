import { DeletePersonDialog } from "./delete-person-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LogOutIcon, ShieldAlertIcon, ShieldCheckIcon } from "@/web/lib/icons";
import { useState } from "react";

import { suspensionSchema } from "@/shared/team/people";
import { ActForButton } from "@/web/features/act-for";
import { PlanLessonDialog } from "@/web/features/team-booking";
import { useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";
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

import { personQuery } from "./people-queries";
import type { PersonFile } from "./people-queries";
import { EMPTY_SUSPENSION } from "./suspension";
import { SuspensionFields } from "./suspension-fields";

function SuspendDialog({ person }: { person: PersonFile["person"] }) {
  const queryClient = useQueryClient();
  const [isOpen, setOpen] = useState(false);
  const [suspension, setSuspension] = useState(EMPTY_SUSPENSION);
  const [error, setError] = useState<string | null>(null);

  const suspend = useMutation({
    mutationFn: async () =>
      call(
        api.api.team.people[":id"].suspensions.$post({
          param: { id: person.id },
          json: suspensionSchema.parse(suspension),
        }),
      ),
    onSuccess: () => {
      setOpen(false);

      toastSuccess("Compte suspendu");
    },
    onError: (failure) => toastError(failure),
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["team", "people"] }),
  });

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);

        setSuspension(EMPTY_SUSPENSION);

        setError(null);
      }}
      open={isOpen}
    >
      <DialogTrigger render={<Button variant="outline" />}>
        <ShieldAlertIcon aria-hidden="true" />
        Suspendre
      </DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>Suspendre {person.name}</DialogTitle>
          <DialogDescription>
            La personne peut se connecter et lire le message, mais ne peut plus rien demander ni
            accepter.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <SuspensionFields error={error} onChange={setSuspension} value={suspension} />
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Annuler</DialogClose>
          <Button
            disabled={suspend.isPending}
            onClick={() => {
              const parsed = suspensionSchema.safeParse(suspension);

              if (parsed.success) {
                setError(null);

                suspend.mutate();
              } else {
                setError(parsed.error.issues[0]?.message ?? "Complétez les deux textes.");
              }
            }}
            variant="destructive"
          >
            Suspendre le compte
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}

/** Lifting is undone by suspending again, so it acts at once, without a dialog. */
function ReactivateButton({ person }: { person: PersonFile["person"] }) {
  const reactivate = useOptimisticMutation({
    queryKey: personQuery(person.id).queryKey,
    mutationFn: async () =>
      call(api.api.team.people[":id"].suspensions.lift.$post({ param: { id: person.id } })),
    apply: (file) => {
      const liftedAt = new Date().toISOString();

      return {
        ...file,
        person: { ...file.person, suspension: null },
        suspensions: file.suspensions.map((row) =>
          row.suspension.liftedAt ? row : { ...row, suspension: { ...row.suspension, liftedAt } },
        ),
      };
    },
    invalidate: [["team", "people"]],
    onSuccess: () => toastSuccess(`${person.name} peut de nouveau utiliser l’app`),
  });

  return (
    <Button onClick={() => reactivate.mutate()} variant="outline">
      <ShieldCheckIcon aria-hidden="true" />
      Lever la suspension
    </Button>
  );
}

export function PersonActions({ person }: { person: PersonFile["person"] }) {
  const viewer = useViewer();

  const signOut = useMutation({
    mutationFn: async () =>
      call(api.api.team.people[":id"]["sign-out"].$post({ param: { id: person.id } })),
    onSuccess: () => toastSuccess(`${person.name} est déconnecté partout`),
    onError: (failure) => toastError(failure),
  });

  if (person.id === viewer.id) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2 max-sm:*:flex-1">
      <ActForButton person={person} />
      {person.roles.includes("student") && (
        <PlanLessonDialog student={{ id: person.id, name: person.name }} />
      )}
      <Button disabled={signOut.isPending} onClick={() => signOut.mutate()} variant="outline">
        <LogOutIcon aria-hidden="true" />
        Déconnecter
      </Button>
      {person.suspension ? <ReactivateButton person={person} /> : <SuspendDialog person={person} />}
      {viewer.roles.includes("admin") && <DeletePersonDialog person={person} />}
    </div>
  );
}
