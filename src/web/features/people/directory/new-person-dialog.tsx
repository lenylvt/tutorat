import { displayName } from "@/shared/display-name";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { z } from "zod";

import { LEVELS, ROLES } from "@/shared/db/column-values";
import { LEVEL_LABELS } from "@/shared/levels";
import { ROLE_LABELS, canChangeRole } from "@/shared/roles";
import type { Role } from "@/shared/roles";
import { newPersonSchema } from "@/shared/team/new-person";
import { useSchool, useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { PlusIcon } from "@/web/lib/icons";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Checkbox } from "@/web/lib/ui/checkbox";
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
import { Label } from "@/web/lib/ui/label";
import { Spinner } from "@/web/lib/ui/spinner";

type NewPerson = z.infer<typeof newPersonSchema>;

const NO_CLASS = "none";

function emptyDraft() {
  const draft: NewPerson = {
    email: "",
    name: "",
    roles: ["student"],
    level: null,
    track: null,
    classId: null,
  };

  return draft;
}

export function NewPersonDialog() {
  const school = useSchool();
  const viewer = useViewer();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isOpen, setOpen] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: async (person: NewPerson) => call(api.api.team.people.$post({ json: person })),
    onSuccess: (person, input) => {
      setOpen(false);

      toastSuccess("Compte créé", `${input.name} reçoit un e-mail pour se connecter.`);

      void navigate({ to: "/equipe/personnes/$userId", params: { userId: person.id } });
    },
    onError: (failure) => toastError(failure),
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["team", "people"] }),
  });

  function toggleRole(role: Role, isOn: boolean) {
    setDraft({
      ...draft,
      roles: isOn ? [...draft.roles, role] : draft.roles.filter((candidate) => candidate !== role),
    });
  }

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          setDraft(emptyDraft());

          setError(null);
        }
      }}
      open={isOpen}
    >
      <DialogTrigger render={<Button variant="outline" />}>
        <PlusIcon aria-hidden="true" />
        Nouvelle personne
      </DialogTrigger>
      <DialogPopup className="sm:max-w-xl">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();

            const parsed = newPersonSchema.safeParse(draft);

            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Fiche incomplète.");

              return;
            }

            setError(null);

            create.mutate(parsed.data);
          }}
        >
          <DialogHeader>
            <DialogTitle>Nouvelle personne</DialogTitle>
            <DialogDescription>
              La personne recevra une invitation. Les tuteurs et les profs sont validés d’office.
            </DialogDescription>
          </DialogHeader>
          <DialogPanel className="flex flex-col gap-4">
            <Field>
              <FieldLabel>Identifiant Monlycée</FieldLabel>
              <Input
                autoComplete="off"
                className="pointer-coarse:text-[16px]"
                onChange={(event) => {
                  const email = event.target.value.trim().toLowerCase();

                  setDraft({
                    ...draft,
                    email,
                    name:
                      draft.name === "" || draft.name === displayName(draft.email)
                        ? displayName(email)
                        : draft.name,
                  });
                }}
                autoCapitalize="none"
                placeholder="prenom.nom"
                value={draft.email}
              />
            </Field>
            <Field>
              <FieldLabel>Nom affiché</FieldLabel>
              <Input
                className="pointer-coarse:text-[16px]"
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                value={draft.name}
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>Niveau</FieldLabel>
                <ChoiceSelect
                  ariaLabel="Niveau"
                  onChange={(level) => setDraft({ ...draft, level, classId: null })}
                  options={LEVELS.map((level) => ({ value: level, label: LEVEL_LABELS[level] }))}
                  placeholder="Aucun"
                  value={draft.level}
                />
              </Field>
              <Field>
                <FieldLabel>Classe</FieldLabel>
                <ChoiceCombobox
                  ariaLabel="Classe"
                  onChange={(classId) => {
                    const schoolClass = school.classes.find(
                      (candidate) => candidate.id === classId,
                    );

                    setDraft({
                      ...draft,
                      classId: classId === NO_CLASS ? null : classId,
                      track: schoolClass?.track ?? draft.track,
                    });
                  }}
                  options={[
                    { value: NO_CLASS, label: "Aucune" },
                    ...school.classes
                      .filter((schoolClass) => schoolClass.level === draft.level)
                      .map((schoolClass) => ({ value: schoolClass.id, label: schoolClass.name })),
                  ]}
                  placeholder="Aucune"
                  value={draft.classId ?? NO_CLASS}
                />
              </Field>
            </div>
            <fieldset className="flex flex-col gap-1">
              <legend className="pb-1 font-medium">Rôles</legend>
              <div className="flex flex-wrap gap-x-5">
                {ROLES.filter((role) => canChangeRole(viewer.roles, role)).map((role) => (
                  <Label className="flex min-h-11 items-center gap-2 font-normal" key={role}>
                    <Checkbox
                      checked={draft.roles.includes(role)}
                      onCheckedChange={(isOn) => toggleRole(role, isOn)}
                    />
                    {ROLE_LABELS[role]}
                  </Label>
                ))}
              </div>
            </fieldset>
            {error && <p className="text-destructive-foreground text-sm">{error}</p>}
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>Fermer</DialogClose>
            <Button disabled={create.isPending} type="submit">
              {create.isPending && <Spinner aria-hidden="true" />}
              Créer le compte
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
