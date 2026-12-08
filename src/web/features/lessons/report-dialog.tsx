import { useMutation } from "@tanstack/react-query";
import { FlagIcon } from "@/web/lib/icons";
import { useState } from "react";

import { reportSchema } from "@/shared/reports";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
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
import { Field, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Spinner } from "@/web/lib/ui/spinner";
import { Textarea } from "@/web/lib/ui/textarea";

/** "Signaler un problème": free text, read only by the team. */
export function ReportDialog({ lessonId }: { lessonId: string | null }) {
  const [isOpen, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  const send = useMutation({
    mutationFn: async (text: string) =>
      call(api.api.reports.$post({ json: { lessonId, body: text } })),
    onSuccess: () => {
      setOpen(false);

      setBody("");

      toastSuccess("Signalement envoyé", "L’équipe va le lire.");
    },
    onError: (failure) => toastError(failure),
  });

  return (
    <Dialog onOpenChange={setOpen} open={isOpen}>
      <DialogTrigger render={<Button variant="ghost" />}>
        <FlagIcon aria-hidden="true" />
        Signaler un problème
      </DialogTrigger>
      <DialogPopup>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();

            const parsed = reportSchema.safeParse({ lessonId, body });

            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Texte invalide.");

              return;
            }

            setError(null);

            send.mutate(parsed.data.body);
          }}
        >
          <DialogHeader>
            <DialogTitle>Signaler un problème</DialogTitle>
            <DialogDescription>
              Seule l’équipe le lit. Vous pouvez aussi en parler dans le chat support.
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <Field invalid={error !== null}>
              <FieldLabel>Ce qui s’est passé</FieldLabel>
              <Textarea
                maxLength={2000}
                onChange={(event) => setBody(event.target.value)}
                value={body}
              />
              {error && <FieldError match>{error}</FieldError>}
            </Field>
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>Annuler</DialogClose>
            <Button disabled={send.isPending} type="submit">
              {send.isPending && <Spinner aria-hidden="true" />}
              Envoyer à l’équipe
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
