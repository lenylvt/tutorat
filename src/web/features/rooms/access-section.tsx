import { useMutation, useQueryClient } from "@tanstack/react-query";
import { XIcon } from "@/web/lib/icons";

import { PersonLink } from "@/web/features/links";
import { PersonCombobox } from "@/web/features/messages";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { Section } from "@/web/lib/screen/section";
import { toastError } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";

import { roomQuery } from "./room-queries";

type Tutor = { id: string; name: string };

/** For a room not open to all: the tutors who may offer it. Each change saves at once. */
export function AccessSection({
  roomId,
  access,
  canEdit,
}: {
  roomId: string;
  access: Array<Tutor>;
  canEdit: boolean;
}) {
  const queryClient = useQueryClient();
  const query = roomQuery(roomId);

  const save = useMutation({
    mutationFn: async (next: Array<Tutor>) =>
      call(
        api.api.rooms[":id"].access.$put({
          param: { id: roomId },
          json: { tutorIds: next.map((tutor) => tutor.id) },
        }),
      ),
    onMutate: async (next) => {
      await queryClient.cancelQueries(query);

      const previous = queryClient.getQueryData(query.queryKey);

      queryClient.setQueryData(query.queryKey, (current) =>
        current ? { ...current, access: next } : current,
      );

      return { previous };
    },
    onError: (error, next, context) => {
      queryClient.setQueryData(query.queryKey, context?.previous);

      toastError(error, () => save.mutate(next));
    },
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["rooms"] }),
  });

  return (
    <Section
      hint="Seuls ces tuteurs peuvent proposer cette salle."
      isFlush
      title="Tuteurs autorisés"
    >
      {access.length === 0 && (
        <p className="px-4 py-3 text-muted-foreground">
          Personne pour l’instant : ajoutez les tuteurs autorisés.
        </p>
      )}
      {access.map((tutor) => (
        <div className="flex min-h-11 items-center gap-2 px-4 py-1.5" key={tutor.id}>
          <span className="flex-1">
            <PersonLink id={tutor.id} name={tutor.name} />
          </span>
          {canEdit && (
            <Button
              aria-label={`Retirer ${tutor.name}`}
              onClick={() => save.mutate(access.filter((other) => other.id !== tutor.id))}
              size="icon"
              variant="ghost"
            >
              <XIcon aria-hidden="true" />
            </Button>
          )}
        </div>
      ))}
      {canEdit && (
        <div className="px-4 py-3">
          <PersonCombobox
            label="Ajouter un tuteur"
            onPick={(person) => {
              if (!access.some((tutor) => tutor.id === person.id)) {
                save.mutate([...access, { id: person.id, name: person.name }]);
              }
            }}
            role="tutor"
          />
        </div>
      )}
    </Section>
  );
}
