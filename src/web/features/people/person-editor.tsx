import { identifiantOf } from "@/shared/auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { z } from "zod";

import { LEVELS, ROLES } from "@/shared/db/column-values";
import { LEVEL_LABELS } from "@/shared/levels";
import { ROLE_LABELS, canChangeRole } from "@/shared/roles";
import { personUpdateSchema } from "@/shared/team/people";
import { useSchool, useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Checkbox } from "@/web/lib/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { Label } from "@/web/lib/ui/label";

import { personQuery } from "./people-queries";
import type { PersonFile } from "./people-queries";

type PersonUpdate = z.infer<typeof personUpdateSchema>;

const NO_CLASS = "none";

const TUTOR_STATUS_OPTIONS = [
  { value: "none", label: "Pas tuteur" },
  { value: "pending", label: "En vérification" },
  { value: "active", label: "Actif" },
] as const;

/** The team corrects a profile; only the admin hands out or takes back a team role. */
export function PersonEditor({ person }: { person: PersonFile["person"] }) {
  const viewer = useViewer();
  const school = useSchool();
  const queryClient = useQueryClient();
  const isAdmin = viewer.roles.includes("admin");
  const isSelf = viewer.id === person.id;

  const [draft, setDraft] = useState<PersonUpdate>({
    name: person.name,
    email: identifiantOf(person.email),
    level: person.level,
    track: person.track,
    classId: person.classId,
    tutorStatus: person.tutorStatus,
    maxStudents: person.maxStudents,
    roles: person.roles,
  });

  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async (update: PersonUpdate) =>
      call(api.api.team.people[":id"].$patch({ param: { id: person.id }, json: update })),
    onSuccess: () => toastSuccess("Fiche enregistrée"),
    onError: (failure) => toastError(failure),
    onSettled: async () =>
      queryClient
        .invalidateQueries({ queryKey: ["team", "people"] })
        .then(async () => queryClient.invalidateQueries(personQuery(person.id))),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();

        const parsed = personUpdateSchema.safeParse(draft);

        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Fiche invalide.");

          return;
        }

        setError(null);

        save.mutate(parsed.data);
      }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel>Nom affiché</FieldLabel>
          <Input
            className="pointer-coarse:text-[16px]"
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            value={draft.name}
          />
        </Field>
        <Field>
          <FieldLabel>Identifiant Monlycée</FieldLabel>
          <Input
            autoComplete="off"
            className="pointer-coarse:text-[16px]"
            onChange={(event) => setDraft({ ...draft, email: event.target.value })}
            autoCapitalize="none"
            value={draft.email}
          />
          <FieldDescription>Cet identifiant sert à se connecter.</FieldDescription>
        </Field>
      </div>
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
              const schoolClass = school.classes.find((candidate) => candidate.id === classId);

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
        <Field>
          <FieldLabel>Statut de tuteur</FieldLabel>
          <ChoiceSelect
            ariaLabel="Statut de tuteur"
            onChange={(tutorStatus) => setDraft({ ...draft, tutorStatus })}
            options={TUTOR_STATUS_OPTIONS}
            placeholder="Pas tuteur"
            value={draft.tutorStatus}
          />
        </Field>
        <Field>
          <FieldLabel>Élèves au plus par séance</FieldLabel>
          <Input
            inputMode="numeric"
            max={12}
            min={1}
            onChange={(event) => setDraft({ ...draft, maxStudents: Number(event.target.value) })}
            type="number"
            value={draft.maxStudents}
          />
        </Field>
      </div>
      <fieldset className="flex flex-col gap-1">
        <legend className="pb-1 font-medium">Rôles</legend>
        {!isAdmin && (
          <p className="text-muted-foreground text-sm">
            Seul l’admin change les rôles admin, staff et référent.
          </p>
        )}
        <div className="flex flex-wrap gap-x-5">
          {ROLES.map((role) => (
            <Label className="flex min-h-11 items-center gap-2 font-normal" key={role}>
              <Checkbox
                checked={draft.roles.includes(role)}
                // Nobody takes their own team role away by mistake.
                disabled={
                  !canChangeRole(viewer.roles, role) ||
                  (isSelf && role !== "student" && role !== "tutor" && role !== "teacher")
                }
                onCheckedChange={(isOn) =>
                  setDraft({
                    ...draft,
                    roles: isOn
                      ? [...draft.roles, role]
                      : draft.roles.filter((candidate) => candidate !== role),
                  })
                }
              />
              {ROLE_LABELS[role]}
            </Label>
          ))}
        </div>
      </fieldset>
      {error && <p className="text-destructive-foreground text-sm">{error}</p>}
      <Button disabled={save.isPending} type="submit">
        Enregistrer la fiche
      </Button>
    </form>
  );
}
