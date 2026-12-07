import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { PencilIcon } from "lucide-react";

import { canAdminister } from "@/shared/roles";
import { LessonRow } from "@/web/features/lessons";
import { useViewer } from "@/web/features/session";
import { DeleteButton } from "@/web/lib/controls/delete-button";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { AccessSection } from "./access-section";
import { OpeningsSection } from "./openings-section";
import { RoomDialog } from "./room-dialog";
import { roomQuery, useRoomMutations } from "./room-queries";

/** A room's file: its details, when it opens, who may offer it, and what is booked in it. */
export function RoomPage({ roomId }: { roomId: string }) {
  const file = useQuery(roomQuery(roomId));
  const canEdit = canAdminister(useViewer().roles);
  const { update, remove } = useRoomMutations();
  const navigate = useNavigate();
  const room = file.data?.room;

  return (
    <Page
      actions={
        room &&
        canEdit && (
          <>
            <Button
              onClick={() =>
                update.mutate({
                  id: room.id,
                  name: room.name,
                  capacity: room.capacity,
                  isOpenToAll: room.isOpenToAll,
                  isDefault: room.isDefault,
                  active: !room.active,
                })
              }
              variant="outline"
            >
              {room.active ? "Fermer la salle" : "Rouvrir la salle"}
            </Button>
            <RoomDialog
              initial={{
                name: room.name,
                capacity: room.capacity,
                isOpenToAll: room.isOpenToAll,
                isDefault: room.isDefault,
                active: room.active,
              }}
              onSave={(draft) => update.mutate({ id: room.id, ...draft })}
              submitLabel="Enregistrer"
              title={`Modifier ${room.name}`}
              trigger={<Button variant="outline" />}
              triggerLabel={
                <>
                  <PencilIcon aria-hidden="true" />
                  Modifier
                </>
              }
            />
            <DeleteButton
              consequence="Ses séances à venir n’ont plus de salle et sont à replacer dans le planning. « Fermer la salle » la garde pour plus tard."
              label="Supprimer"
              onConfirm={() => {
                remove.mutate(room.id);

                void navigate({ to: "/equipe/etablissement", search: { onglet: "salles" } });
              }}
              question={`Supprimer ${room.name} ?`}
            />
          </>
        )
      }
      description={
        room
          ? `${room.capacity} places · ${room.isOpenToAll ? "ouverte à tous les tuteurs" : "tuteurs choisis"}`
          : undefined
      }
      title={room?.name ?? "Salle"}
    >
      {file.isPending && <LoadingRows count={6} />}
      {file.isError && <ErrorState error={file.error} onRetry={() => void file.refetch()} />}
      {file.data && room && (
        <>
          <div className="flex gap-2">
            {room.isDefault && <Badge variant="info">Salle par défaut</Badge>}
            {!room.active && <Badge variant="secondary">Fermée</Badge>}
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <OpeningsSection
              canEdit={canEdit}
              key={room.id}
              openings={file.data.openings}
              roomId={room.id}
            />
            <div className="flex flex-col gap-5">
              {!room.isOpenToAll && (
                <AccessSection access={file.data.access} canEdit={canEdit} roomId={room.id} />
              )}
              <Section isFlush title="Séances à venir">
                {file.data.lessons.length === 0 && (
                  <p className="px-4 py-3 text-muted-foreground">
                    Aucune séance prévue dans cette salle.
                  </p>
                )}
                {file.data.lessons.map((lesson) => (
                  <LessonRow key={lesson.id} lesson={lesson} />
                ))}
              </Section>
            </div>
          </div>
        </>
      )}
    </Page>
  );
}
