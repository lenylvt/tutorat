import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { z } from "zod";

import { teamDirectSchema } from "@/shared/team/team-direct";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { PlusIcon } from "@/web/lib/icons";
import { toastSuccess } from "@/web/lib/toast-error";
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
import { Spinner } from "@/web/lib/ui/spinner";

import { PersonField } from "./person-field";
import type { PickedPerson } from "./picked-person";
import { useTeamChange } from "./use-team-change";

/** Opens a direct chat between two people, as if one had written to the other; both are told. */
export function OpenDirectDialog() {
  const navigate = useNavigate();
  const [isOpen, setOpen] = useState(false);
  const [first, setFirst] = useState<PickedPerson | null>(null);
  const [second, setSecond] = useState<PickedPerson | null>(null);
  const [error, setError] = useState<string | null>(null);

  const open = useTeamChange(
    [["conversations"]],
    async (pair: z.infer<typeof teamDirectSchema>) =>
      call(api.api.team.conversations.direct.$post({ json: pair })),
    ({ conversationId }) => {
      setOpen(false);

      toastSuccess("Conversation ouverte", "Les deux personnes sont prévenues.");

      void navigate({ to: "/messages/$conversationId", params: { conversationId } });
    },
  );

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          setFirst(null);

          setSecond(null);

          setError(null);
        }
      }}
      open={isOpen}
    >
      <DialogTrigger render={<Button variant="outline" />}>
        <PlusIcon aria-hidden="true" />
        Nouvelle conversation
      </DialogTrigger>
      <DialogPopup>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();

            const parsed = teamDirectSchema.safeParse({
              firstId: first?.id ?? "",
              secondId: second?.id ?? "",
            });

            if (!parsed.success || first === null || second === null) {
              setError(parsed.error?.issues[0]?.message ?? "Choisissez deux personnes.");

              return;
            }

            setError(null);

            open.mutate(parsed.data);
          }}
        >
          <DialogHeader>
            <DialogTitle>Nouvelle conversation</DialogTitle>
            <DialogDescription>
              Un chat entre deux personnes ; s’il existe déjà, il s’ouvre.
            </DialogDescription>
          </DialogHeader>
          <DialogPanel className="flex flex-col gap-4">
            <PersonField label="Première personne" onChange={setFirst} value={first} />
            <PersonField label="Deuxième personne" onChange={setSecond} value={second} />
            {error && <p className="text-destructive-foreground text-sm">{error}</p>}
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>Fermer</DialogClose>
            <Button disabled={open.isPending} type="submit">
              {open.isPending && <Spinner aria-hidden="true" />}
              Ouvrir la conversation
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
