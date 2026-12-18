import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { identifiantOf } from "@/shared/auth";
import { api } from "@/web/lib/api";
import { call, errorMessage } from "@/web/lib/api-call";
import { toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogPopup,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogPanel,
  DialogFooter,
  DialogClose,
} from "@/web/lib/ui/dialog";
import { Field, FieldLabel } from "@/web/lib/ui/field";
import { Textarea } from "@/web/lib/ui/textarea";
import type { Person } from "../people-queries";
import { previewImport } from "./preview-import";

const COUNT = new Intl.NumberFormat("fr-FR");

export function ImportPeopleDialog({ people }: { people: Array<Person> }) {
  const client = useQueryClient();
  const [isOpen, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<ReturnType<typeof previewImport> | null>(null);
  const [completed, setCompleted] = useState(0);
  const [errors, setErrors] = useState<Array<string>>([]);

  const creation = useMutation({
    mutationFn: async (accounts: ReturnType<typeof previewImport>["accounts"]) => {
      const failures: Array<string> = [];
      const remaining: Array<string> = [];

      // Each successful creation queues its own invitation, even if a later account fails.
      for (const [index, account] of accounts.entries()) {
        try {
          await call(api.api.team.people.$post({ json: account }));
        } catch (error) {
          const id = identifiantOf(account.email);

          remaining.push(id);

          failures.push(`${id} · ${errorMessage(error)}`);
        }

        setCompleted(index + 1);
      }

      return { failures, remaining };
    },
    onSuccess: ({ failures, remaining }) => {
      if (failures.length) {
        setText(remaining.join("\n"));

        setPreview(null);

        setErrors(failures);
      } else {
        setOpen(false);

        toastSuccess("Comptes créés", "Les invitations sont en cours d’envoi.");
      }
    },
    onSettled: async () => client.invalidateQueries({ queryKey: ["team"] }),
  });

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(next) => {
        if (creation.isPending) {
          return;
        }

        if (next) {
          setText("");

          setPreview(null);

          setErrors([]);
        }

        setOpen(next);
      }}
    >
      <DialogTrigger render={<Button variant="outline" />}>Ajout groupé</DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{preview ? "Récapitulatif" : "Ajouter plusieurs élèves"}</DialogTitle>
          <DialogDescription>
            {preview
              ? "Chaque nouvel élève recevra une invitation et choisira sa classe à la première connexion."
              : "Séparez les identifiants par des espaces, des virgules ou des retours à la ligne. Les doublons sont ignorés."}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex flex-col gap-3">
          {preview ? (
            <>
              {preview.invalid.length > 0 && (
                <p className="break-all text-destructive-foreground" role="alert">
                  Identifiants à corriger ou à retirer avant l’ajout ·{" "}
                  {preview.invalid.map((value) => value.split("@")[0]).join(", ")}
                </p>
              )}
              {preview.skipped.length > 0 && (
                <p className="break-all text-muted-foreground">
                  Déjà inscrits, sans nouvel envoi · {preview.skipped.map(identifiantOf).join(", ")}
                </p>
              )}
              <p className="font-medium">
                Comptes à créer · {COUNT.format(preview.accounts.length)}
              </p>
              <ul className="divide-y">
                {preview.accounts.map((account) => (
                  <li
                    className="flex flex-wrap justify-between gap-2 py-2 break-all"
                    key={account.email}
                  >
                    {account.name}
                    <span className="text-muted-foreground">{identifiantOf(account.email)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <Field>
                <FieldLabel>Identifiants Monlycée</FieldLabel>
                <Textarea
                  autoCapitalize="none"
                  spellCheck={false}
                  rows={6}
                  placeholder={"lea.martin\npaul.dupont2"}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                />
              </Field>
              {errors.length > 0 && (
                <div role="alert" className="text-destructive-foreground">
                  Seuls les échecs restent dans la liste.
                  {errors.map((message) => (
                    <p key={message}>{message}</p>
                  ))}
                </div>
              )}
            </>
          )}
        </DialogPanel>
        <DialogFooter>
          {preview ? (
            <>
              <Button
                variant="ghost"
                disabled={creation.isPending}
                onClick={() => setPreview(null)}
              >
                Modifier
              </Button>
              {preview.accounts.length > 0 && !preview.invalid.length && (
                <Button
                  disabled={creation.isPending}
                  onClick={() => {
                    setCompleted(0);

                    creation.mutate(preview.accounts);
                  }}
                >
                  {creation.isPending
                    ? `Création · ${COUNT.format(completed)} / ${COUNT.format(preview.accounts.length)}`
                    : "Créer et inviter"}
                </Button>
              )}
            </>
          ) : (
            <>
              <DialogClose render={<Button variant="ghost" />}>Annuler</DialogClose>
              <Button
                onClick={() => {
                  setPreview(previewImport(text, people));
                }}
                disabled={!/[^\s,;]/u.test(text)}
              >
                Voir le récapitulatif
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
