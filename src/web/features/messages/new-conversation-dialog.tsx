import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { PlusIcon } from "@/web/lib/icons";
import { useState } from "react";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@/web/lib/ui/dialog";
import { Field, FieldLabel } from "@/web/lib/ui/field";
import { Spinner } from "@/web/lib/ui/spinner";
import { Textarea } from "@/web/lib/ui/textarea";

import { PersonCombobox } from "./person-combobox";
import type { FoundPerson } from "./person-combobox";

/** A direct chat opens at once with someone already met; otherwise it sends a chat request. */
export function NewConversationDialog() {
  const navigate = useNavigate();
  const [isOpen, setOpen] = useState(false);
  const [needsRequest, setNeedsRequest] = useState<FoundPerson | null>(null);
  const [message, setMessage] = useState("");

  const open = useMutation({
    mutationFn: async (person: FoundPerson) =>
      call(api.api.conversations.direct.$post({ json: { userId: person.id } })),
    onSuccess: (result, person) => {
      if (result.conversationId) {
        setOpen(false);

        void navigate({
          to: "/messages/$conversationId",
          params: { conversationId: result.conversationId },
        });
      } else {
        setNeedsRequest(person);
      }
    },
    onError: (error) => toastError(error),
  });

  const request = useMutation({
    mutationFn: async (person: FoundPerson) =>
      call(api.api["chat-requests"].$post({ json: { toId: person.id, message: message.trim() } })),
    onSuccess: (_result, person) => {
      setOpen(false);

      toastSuccess("Demande envoyée", `${person.name} peut l’accepter ou la refuser.`);
    },
    onError: (error) => toastError(error),
  });

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);

        setNeedsRequest(null);

        setMessage("");
      }}
      open={isOpen}
    >
      <DialogTrigger render={<Button />}>
        <PlusIcon aria-hidden="true" />
        Nouveau message
      </DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>
            {needsRequest ? `Demander à ${needsRequest.name}` : "Nouvelle conversation"}
          </DialogTitle>
          <DialogDescription>
            {needsRequest
              ? "Vous n’avez pas encore eu de séance ensemble : la personne doit d’abord accepter."
              : "Avec quelqu’un que vous avez déjà vu en séance, le chat s’ouvre tout de suite."}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          {needsRequest ? (
            <Field>
              <FieldLabel>Un mot (facultatif)</FieldLabel>
              <Textarea
                maxLength={500}
                onChange={(event) => setMessage(event.target.value)}
                value={message}
              />
            </Field>
          ) : (
            <PersonCombobox onPick={(person) => open.mutate(person)} />
          )}
        </DialogPanel>
        {needsRequest && (
          <DialogFooter>
            <Button onClick={() => setNeedsRequest(null)} variant="ghost">
              Retour
            </Button>
            <Button disabled={request.isPending} onClick={() => request.mutate(needsRequest)}>
              {request.isPending && <Spinner aria-hidden="true" />}
              Envoyer la demande
            </Button>
          </DialogFooter>
        )}
      </DialogPopup>
    </Dialog>
  );
}
