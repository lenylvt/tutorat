import { useQuery } from "@tanstack/react-query";
import { DoorOpenIcon, PlusIcon } from "@/web/lib/icons";
import { useMemo } from "react";

import { canAdminister } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { FILTER_SELECT_CLASS } from "@/web/lib/controls/filter-select-class";
import { SearchInput } from "@/web/lib/controls/search-input";
import { formatCountOf } from "@/web/lib/format";
import { matchesText } from "@/web/lib/matches-text";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { Section } from "@/web/lib/screen/section";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { VirtualRows } from "@/web/lib/screen/virtual-rows";
import { Button } from "@/web/lib/ui/button";

import { RoomDialog } from "./room-dialog";
import { roomsQuery } from "./room-queries";
import { useRoomMutations } from "./use-room-mutations";
import { RoomRow } from "./room-row";
import { sortRooms } from "./sort-rooms";
import type { RoomsSearch } from "./rooms-search";

const ALL = "all";

const ACCESS_OPTIONS = [
  { value: ALL, label: "Tous les accès" },
  { value: "tous", label: "Tous les tuteurs" },
  { value: "choisis", label: "Tuteurs choisis" },
] as const;

const OPENING_OPTIONS = [
  { value: ALL, label: "Tous les créneaux" },
  { value: "avec", label: "Avec créneaux" },
  { value: "sans", label: "Sans créneau" },
] as const;

type RoomsPageProps = {
  search: RoomsSearch;
  onSearchChange: (search: RoomsSearch) => void;
};

/** Where lessons take place: open and closed rooms, searched by name, access and open hours. */
export function RoomsPage({ search, onSearchChange }: RoomsPageProps) {
  const rooms = useQuery(roomsQuery);
  const canEdit = canAdminister(useViewer().roles);
  const { create } = useRoomMutations();
  const tab = search.onglet ?? "ouvertes";

  const openingCounts = useMemo(() => {
    const counts = new Map<string, number>();

    for (const opening of rooms.data?.openings ?? []) {
      counts.set(opening.roomId, (counts.get(opening.roomId) ?? 0) + 1);
    }

    return counts;
  }, [rooms.data]);

  const all = useMemo(() => sortRooms(rooms.data?.rooms ?? []), [rooms.data]);

  const open = all.filter((room) => room.active);
  const hasFilter = Boolean(search.q || search.acces || search.creneaux);

  const shown = (tab === "ouvertes" ? open : all.filter((room) => !room.active)).filter((room) => {
    const openings = openingCounts.get(room.id) ?? 0;

    return (
      matchesText(search.q ?? "", room.name) &&
      (!search.acces || room.isOpenToAll === (search.acces === "tous")) &&
      (!search.creneaux || openings > 0 === (search.creneaux === "avec"))
    );
  });

  const addRoom = canEdit && (
    <RoomDialog
      onSave={(draft) => create.mutate(draft)}
      submitLabel="Ajouter la salle"
      title="Nouvelle salle"
      trigger={<Button />}
      triggerLabel={
        <>
          <PlusIcon aria-hidden="true" />
          Ajouter une salle
        </>
      }
    />
  );

  return (
    <Page
      actions={addRoom}
      hint="Les salles où les séances ont lieu, leurs créneaux d’ouverture et qui peut les proposer."
      title="Salles"
    >
      {rooms.isPending && <LoadingRows count={6} />}
      {rooms.isError && <ErrorState error={rooms.error} onRetry={() => void rooms.refetch()} />}
      {rooms.data && all.length === 0 && (
        <EmptyState
          action={addRoom}
          description="Ajoutez au moins la salle d’étude pour que les séances aient un lieu."
          icon={DoorOpenIcon}
          title="Aucune salle"
        />
      )}
      {rooms.data && all.length > 0 && (
        <>
          <PageTabs
            onChange={(onglet) => onSearchChange({ ...search, onglet })}
            tabs={[
              { value: "ouvertes", label: "Ouvertes", count: open.length },
              { value: "fermees", label: "Fermées", count: all.length - open.length },
            ]}
            value={tab}
          />
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              label="Nom de la salle"
              onChange={(q) => onSearchChange({ ...search, q: q === "" ? undefined : q })}
              value={search.q ?? ""}
            />
            <ChoiceSelect
              ariaLabel="Accès"
              className={FILTER_SELECT_CLASS}
              onChange={(acces) =>
                onSearchChange({ ...search, acces: acces === ALL ? undefined : acces })
              }
              options={ACCESS_OPTIONS}
              placeholder="Accès"
              value={search.acces ?? ALL}
            />
            <ChoiceSelect
              ariaLabel="Créneaux"
              className={FILTER_SELECT_CLASS}
              onChange={(creneaux) =>
                onSearchChange({ ...search, creneaux: creneaux === ALL ? undefined : creneaux })
              }
              options={OPENING_OPTIONS}
              placeholder="Créneaux"
              value={search.creneaux ?? ALL}
            />
            {hasFilter && (
              <Button
                className="max-sm:flex-1"
                onClick={() => onSearchChange({ onglet: search.onglet })}
                variant="ghost"
              >
                Effacer les filtres
              </Button>
            )}
          </div>
          <Section isFlush title={formatCountOf(shown.length, "salle")}>
            {shown.length === 0 && (
              <p className="px-4 py-3 text-muted-foreground">
                {hasFilter
                  ? "Aucune salle ne correspond."
                  : tab === "fermees"
                    ? "Aucune salle fermée."
                    : "Aucune salle ouverte."}
              </p>
            )}
            <VirtualRows
              className="divide-y"
              renderRow={(room) => (
                <RoomRow openingCount={openingCounts.get(room.id) ?? 0} room={room} />
              )}
              rowKey={(room) => room.id}
              rows={shown}
            />
          </Section>
        </>
      )}
    </Page>
  );
}
