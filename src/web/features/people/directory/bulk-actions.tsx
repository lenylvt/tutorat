import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { z } from "zod";

import { ROLES } from "@/shared/db/column-values";
import { ROLE_LABELS, canChangeRole } from "@/shared/roles";
import { bulkActionSchema } from "@/shared/team/people";
import { useSchool, useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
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
import { Field, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { Textarea } from "@/web/lib/ui/textarea";

import { peopleQuery } from "../people-queries";
import { EMPTY_SUSPENSION } from "../suspension";
import { SuspensionFields } from "../suspension-fields";

type BulkAction = z.infer<typeof bulkActionSchema>["action"];

type Kind = BulkAction["type"];

const ROLE_OPTIONS = ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }));

const TUTOR_STATUS_OPTIONS = [
  { value: "active", label: "Tuteur actif" },
  { value: "pending", label: "Tuteur en vérification" },
  { value: "none", label: "Pas tuteur" },
] as const;

/** Change class, role or tutor status, suspend or reactivate, or notify every selected person at once. */
export function BulkActions({ userIds, onDone }: { userIds: Array<string>; onDone: () => void }) {
  const viewer = useViewer();
  const school = useSchool();
  const queryClient = useQueryClient();
  const roleOptions = ROLE_OPTIONS.filter((option) => canChangeRole(viewer.roles, option.value));

  const kinds = [
    { value: "setClass", label: "Changer de classe" } as const,
    { value: "setTutorStatus", label: "Statut de tuteur" } as const,
    { value: "addRole", label: "Ajouter un rôle" } as const,
    { value: "removeRole", label: "Retirer un rôle" } as const,
    { value: "suspend", label: "Suspendre" } as const,
    { value: "unsuspend", label: "Réactiver (lever les suspensions)" } as const,
    { value: "notify", label: "Envoyer une notification" } as const,
  ];

  const [kind, setKind] = useState<Kind>("notify");
  const [classId, setClassId] = useState<string | null>(null);
  const [role, setRole] = useState<(typeof ROLES)[number]>("tutor");
  const [tutorStatus, setTutorStatus] = useState<"active" | "pending" | "none">("active");
  const [suspension, setSuspension] = useState(EMPTY_SUSPENSION);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setOpen] = useState(false);

  const apply = useMutation({
    mutationFn: async (action: BulkAction) =>
      call(api.api.team.people.bulk.$post({ json: { userIds, action } })),
    onSuccess: ({ affected }) => {
      setOpen(false);

      onDone();

      toastSuccess(
        `${affected} personne${affected > 1 ? "s" : ""} mise${affected > 1 ? "s" : ""} à jour`,
      );
    },
    onError: (failure) => toastError(failure),
    onSettled: async () => queryClient.invalidateQueries(peopleQuery),
  });

  function action() {
    if (kind === "setClass") {
      return classId ? { type: kind, classId } : null;
    }

    if (kind === "addRole" || kind === "removeRole") {
      return { type: kind, role };
    }

    if (kind === "setTutorStatus") {
      return { type: kind, tutorStatus };
    }

    if (kind === "unsuspend") {
      return { type: kind };
    }

    return kind === "suspend" ? { type: kind, suspension } : { type: kind, title, body };
  }

  function submit() {
    const parsed = bulkActionSchema.safeParse({ userIds, action: action() });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Complétez l’action.");

      return;
    }

    setError(null);

    apply.mutate(parsed.data.action);
  }

  return (
    <Dialog onOpenChange={setOpen} open={isOpen}>
      <DialogTrigger render={<Button />}>Action groupée</DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>
            {userIds.length} personne{userIds.length > 1 ? "s" : ""} sélectionnée
            {userIds.length > 1 ? "s" : ""}
          </DialogTitle>
          <DialogDescription>L’action est notée dans le journal.</DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex flex-col gap-4">
          <Field>
            <FieldLabel>Action</FieldLabel>
            <ChoiceSelect
              ariaLabel="Action"
              onChange={setKind}
              options={kinds}
              placeholder="Choisir"
              value={kind}
            />
          </Field>
          {kind === "setClass" && (
            <Field>
              <FieldLabel>Classe</FieldLabel>
              <ChoiceCombobox
                ariaLabel="Classe"
                onChange={setClassId}
                options={school.classes.map((schoolClass) => ({
                  value: schoolClass.id,
                  label: schoolClass.name,
                }))}
                placeholder="Choisir"
                value={classId}
              />
            </Field>
          )}
          {(kind === "addRole" || kind === "removeRole") && (
            <Field>
              <FieldLabel>Rôle</FieldLabel>
              <ChoiceSelect
                ariaLabel="Rôle"
                onChange={setRole}
                options={roleOptions}
                placeholder="Choisir"
                value={role}
              />
            </Field>
          )}
          {kind === "setTutorStatus" && (
            <Field>
              <FieldLabel>Statut</FieldLabel>
              <ChoiceSelect
                ariaLabel="Statut"
                onChange={setTutorStatus}
                options={TUTOR_STATUS_OPTIONS}
                placeholder="Choisir"
                value={tutorStatus}
              />
            </Field>
          )}
          {kind === "suspend" && (
            <SuspensionFields error={null} onChange={setSuspension} value={suspension} />
          )}
          {kind === "notify" && (
            <>
              <Field>
                <FieldLabel>Titre</FieldLabel>
                <Input
                  maxLength={120}
                  onChange={(event) => setTitle(event.target.value)}
                  value={title}
                />
              </Field>
              <Field>
                <FieldLabel>Message</FieldLabel>
                <Textarea
                  maxLength={1000}
                  onChange={(event) => setBody(event.target.value)}
                  value={body}
                />
              </Field>
            </>
          )}
          {error && <p className="text-destructive-foreground text-sm">{error}</p>}
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Annuler</DialogClose>
          <Button disabled={apply.isPending} onClick={submit}>
            Appliquer à {userIds.length}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
