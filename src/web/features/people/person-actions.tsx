import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { EyeIcon, LogOutIcon, ShieldAlertIcon, ShieldCheckIcon } from "@/web/lib/icons";
import { useState } from "react";

import { suspensionSchema } from "@/shared/team/people";
import { useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { authClient } from "@/web/lib/auth-client";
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

      toastSuccess(suspension.kind === "blocked" ? "Compte bloqué" : "Compte suspendu");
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
            {suspension.kind === "blocked" ? "Bloquer le compte" : "Suspendre le compte"}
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
      {person.suspension?.kind === "blocked" ? "Débloquer" : "Lever la suspension"}
    </Button>
  );
}

/** "Voir comme" (admin only), sign out, then suspend last, the heaviest. */
export function PersonActions({ person }: { person: PersonFile["person"] }) {
  const viewer = useViewer();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isAdmin = viewer.roles.includes("admin");

  const signOut = useMutation({
    mutationFn: async () =>
      call(api.api.team.people[":id"]["sign-out"].$post({ param: { id: person.id } })),
    onSuccess: () => toastSuccess(`${person.name} est déconnecté partout`),
    onError: (failure) => toastError(failure),
  });

  const viewAs = useMutation({
    mutationFn: async () => {
      const result = await authClient.admin.impersonateUser({ userId: person.id });

      if (result.error) {
        throw new Error(result.error.message ?? "« Voir comme » a échoué.");
      }
    },
    onSuccess: async () => {
      queryClient.clear();

      await navigate({ to: "/accueil", replace: true });
    },
    onError: (failure) => toastError(failure),
  });

  if (person.id === viewer.id) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button disabled={signOut.isPending} onClick={() => signOut.mutate()} variant="outline">
        <LogOutIcon aria-hidden="true" />
        Déconnecter
      </Button>
      {isAdmin && (
        <Button disabled={viewAs.isPending} onClick={() => viewAs.mutate()} variant="outline">
          <EyeIcon aria-hidden="true" />
          Voir comme
        </Button>
      )}
      {person.suspension ? <ReactivateButton person={person} /> : <SuspendDialog person={person} />}
    </div>
  );
}
