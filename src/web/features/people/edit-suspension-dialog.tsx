import { useState } from "react";

import { suspensionSchema } from "@/shared/team/people";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { PencilIcon } from "@/web/lib/icons";
import { toastSuccess } from "@/web/lib/toast-error";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";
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

import { personQuery } from "./people-queries";
import type { PersonFile } from "./people-queries";
import type { Suspension } from "./suspension";
import { SuspensionFields } from "./suspension-fields";

type Row = PersonFile["suspensions"][number]["suspension"];

type EditSuspensionDialogProps = { personId: string; suspension: Row };

/** A suspension in force, changed in place: its end, the team's reason, the message shown. */
export function EditSuspensionDialog({ personId, suspension }: EditSuspensionDialogProps) {
  const [isOpen, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initial: Suspension = {
    endsOn: suspension.endsOn,
    internalReason: suspension.internalReason,
    messageToUser: suspension.messageToUser,
  };

  const [draft, setDraft] = useState(initial);

  const save = useOptimisticMutation({
    queryKey: personQuery(personId).queryKey,
    mutationFn: async (change: Suspension) =>
      call(
        api.api.team.people[":id"].suspensions[":suspensionId"].$patch({
          param: { id: personId, suspensionId: suspension.id },
          json: change,
        }),
      ),
    apply: (file, change) => ({
      ...file,
      suspensions: file.suspensions.map((row) =>
        row.suspension.id === suspension.id
          ? { ...row, suspension: { ...row.suspension, ...change } }
          : row,
      ),
    }),
    invalidate: [["team", "people"]],
    onSuccess: () => toastSuccess("Suspension modifiée"),
  });

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          setDraft(initial);

          setError(null);
        }
      }}
      open={isOpen}
    >
      <DialogTrigger
        render={<Button className="self-start max-sm:self-stretch" size="sm" variant="ghost" />}
      >
        <PencilIcon aria-hidden="true" />
        Modifier
      </DialogTrigger>
      <DialogPopup>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();

            const parsed = suspensionSchema.safeParse(draft);

            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Complétez les deux textes.");

              return;
            }

            setOpen(false);

            save.mutate(parsed.data);
          }}
        >
          <DialogHeader>
            <DialogTitle>Modifier la suspension</DialogTitle>
          </DialogHeader>
          <DialogPanel>
            <SuspensionFields error={error} onChange={setDraft} value={draft} />
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>Fermer</DialogClose>
            <Button type="submit">Enregistrer la suspension</Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
