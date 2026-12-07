import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { PencilIcon } from "lucide-react";

import { canAdminister } from "@/shared/roles";
import { LessonRow } from "@/web/features/lessons";
import { useViewer } from "@/web/features/session";
import { DeleteButton } from "@/web/lib/controls/delete-button";
import { KeyFigures } from "@/web/lib/screen/key-figures";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { AccessSection } from "./access-section";
import { OpeningsSection } from "./openings-section";
import { RoomDialog } from "./room-dialog";
import { roomQuery, useRoomMutations } from "./room-queries";
import type { RoomTab } from "./room-search";

type RoomPageProps = {
  roomId: string;
  tab: RoomTab | undefined;
  onTabChange: (tab: RoomTab) => void;
};

/** A room's file: its figures, then when it opens, who may offer it, and what is booked in it. */
export function RoomPage({ roomId, tab = "creneaux", onTabChange }: RoomPageProps) {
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

                void navigate({ to: "/equipe/salles" });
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
          {(room.isDefault || !room.active) && (
            <div className="flex flex-wrap gap-1.5">
              {room.isDefault && <Badge variant="info">Salle par défaut</Badge>}
              {!room.active && <Badge variant="secondary">Fermée</Badge>}
            </div>
          )}
          <KeyFigures
            figures={[
              { label: "Places", value: room.capacity },
              { label: "Créneaux ouverts", value: file.data.openings.length },
              {
                label: "Tuteurs autorisés",
                value: room.isOpenToAll ? "Tous" : file.data.access.length,
              },
              { label: "Séances à venir", value: file.data.lessons.length },
            ]}
          />
          <PageTabs
            onChange={onTabChange}
            tabs={[
              { value: "creneaux", label: "Créneaux" },
              { value: "acces", label: "Accès" },
              { value: "seances", label: "Séances", count: file.data.lessons.length },
            ]}
            value={tab}
          />
          {tab === "creneaux" && (
            <OpeningsSection
              canEdit={canEdit}
              key={room.id}
              openings={file.data.openings}
              roomId={room.id}
            />
          )}
          {tab === "acces" &&
            (room.isOpenToAll ? (
              <Section title="Tous les tuteurs">
                <p className="text-muted-foreground">
                  Tous les tuteurs peuvent proposer cette salle. Pour la réserver à certains
                  tuteurs, touchez « Modifier » et décochez « Ouverte à tous les tuteurs ».
                </p>
              </Section>
            ) : (
              <AccessSection access={file.data.access} canEdit={canEdit} roomId={room.id} />
            ))}
          {tab === "seances" && (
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
          )}
        </>
      )}
    </Page>
  );
}
