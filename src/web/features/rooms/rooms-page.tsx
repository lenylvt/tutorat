import { useQuery } from "@tanstack/react-query";
import { DoorOpenIcon, PlusIcon } from "lucide-react";
import { useMemo } from "react";

import { canAdminister } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { SearchInput } from "@/web/lib/controls/search-input";
import { matchesText } from "@/web/lib/matches-text";
import { KeyFigures } from "@/web/lib/screen/key-figures";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { Section } from "@/web/lib/screen/section";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { VirtualRows } from "@/web/lib/screen/virtual-rows";
import { Button } from "@/web/lib/ui/button";

import { RoomDialog } from "./room-dialog";
import { roomsQuery, useRoomMutations } from "./room-queries";
import { RoomRow } from "./room-row";
import type { RoomsSearch } from "./rooms-search";

const ALL = "all";
// Two selects share a row on a phone; from sm they keep one width side by side.
const SELECT_CLASS = "min-w-40 flex-1 sm:w-48 sm:flex-none";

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

const nameOrder = new Intl.Collator("fr", { numeric: true });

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

  const all = useMemo(
    () =>
      (rooms.data?.rooms ?? []).toSorted(
        (left, right) =>
          Number(right.isDefault) - Number(left.isDefault) ||
          nameOrder.compare(left.name, right.name),
      ),
    [rooms.data],
  );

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
      description="Les salles où les séances ont lieu, leurs créneaux d’ouverture et qui peut les proposer."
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
          <KeyFigures
            figures={[
              { label: "Salles ouvertes", value: open.length },
              {
                label: "Places",
                value: open.reduce((total, room) => total + room.capacity, 0),
              },
              {
                label: "Avec créneaux",
                value: open.filter((room) => (openingCounts.get(room.id) ?? 0) > 0).length,
              },
              {
                label: "Tuteurs choisis",
                value: open.filter((room) => !room.isOpenToAll).length,
              },
            ]}
          />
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
              className="w-full sm:w-72"
              label="Nom de la salle"
              onChange={(q) => onSearchChange({ ...search, q: q === "" ? undefined : q })}
              value={search.q ?? ""}
            />
            <ChoiceSelect
              ariaLabel="Accès"
              className={SELECT_CLASS}
              onChange={(acces) =>
                onSearchChange({ ...search, acces: acces === ALL ? undefined : acces })
              }
              options={ACCESS_OPTIONS}
              placeholder="Accès"
              value={search.acces ?? ALL}
            />
            <ChoiceSelect
              ariaLabel="Créneaux"
              className={SELECT_CLASS}
              onChange={(creneaux) =>
                onSearchChange({ ...search, creneaux: creneaux === ALL ? undefined : creneaux })
              }
              options={OPENING_OPTIONS}
              placeholder="Créneaux"
              value={search.creneaux ?? ALL}
            />
            {hasFilter && (
              <Button onClick={() => onSearchChange({ onglet: search.onglet })} variant="ghost">
                Effacer les filtres
              </Button>
            )}
          </div>
          <Section isFlush title={`${shown.length} salle${shown.length > 1 ? "s" : ""}`}>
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
