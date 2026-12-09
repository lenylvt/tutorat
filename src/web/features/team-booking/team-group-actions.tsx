import { useState } from "react";

import { PersonCombobox } from "@/web/features/messages";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { Section } from "@/web/lib/screen/section";
import { toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Field, FieldLabel } from "@/web/lib/ui/field";
import { Spinner } from "@/web/lib/ui/spinner";

import { PersonField } from "./person-field";
import type { PickedPerson } from "./picked-person";
import { useTeamChange } from "./use-team-change";

type TeamGroup = {
  id: string;
  tutorId: string;
  tutorName: string;
  archivedAt: string | null;
};

/**
 * What the team does to a group that its tutor cannot: hand it to another tutor (coming lessons
 * follow) and put a student in at once, without an invitation to accept.
 */
export function TeamGroupActions({ group }: { group: TeamGroup }) {
  const [tutor, setTutor] = useState<PickedPerson | null>({
    id: group.tutorId,
    name: group.tutorName,
  });

  const changeTutor = useTeamChange([["groups"]], async (tutorId: string) =>
    call(api.api.team.groups[":id"].tutor.$put({ param: { id: group.id }, json: { tutorId } })),
  );

  const addMember = useTeamChange([["groups"]], async (studentId: string) =>
    call(
      api.api.team.groups[":id"].members.$post({ param: { id: group.id }, json: { studentId } }),
    ),
  );

  if (group.archivedAt !== null) {
    return null;
  }

  return (
    <Section title="Gestion par l’équipe">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <PersonField label="Tuteur du groupe" onChange={setTutor} role="tutor" value={tutor} />
          {tutor !== null && tutor.id !== group.tutorId && (
            <Button
              className="self-start max-sm:self-stretch"
              disabled={changeTutor.isPending}
              onClick={() =>
                changeTutor.mutate(tutor.id, {
                  onSuccess: () =>
                    toastSuccess(
                      `Le groupe passe à ${tutor.name}`,
                      "Les séances à venir suivent ; tout le monde est prévenu.",
                    ),
                })
              }
            >
              {changeTutor.isPending && <Spinner aria-hidden="true" />}
              Confier le groupe à {tutor.name}
            </Button>
          )}
        </div>
        <Field>
          <FieldLabel>Ajouter un élève sans invitation</FieldLabel>
          <PersonCombobox
            label="Ajouter un élève sans invitation"
            onPick={(person) =>
              addMember.mutate(person.id, {
                onSuccess: () =>
                  toastSuccess(`${person.name} est dans le groupe`, "Il est prévenu."),
              })
            }
            role="student"
          />
        </Field>
      </div>
    </Section>
  );
}
