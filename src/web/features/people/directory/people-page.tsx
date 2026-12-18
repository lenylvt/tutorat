import { ImportPeopleDialog } from "./import-people-dialog";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { formatCountOf } from "@/web/lib/format";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { VirtualRows } from "@/web/lib/screen/virtual-rows";
import { Button } from "@/web/lib/ui/button";

import { NewPersonDialog } from "./new-person-dialog";
import { BulkActions } from "./bulk-actions";
import { ExportPeopleButton } from "./export-people-button";
import { PeopleFilterBar } from "./people-filter-bar";
import type { PEOPLE_TABS } from "./people-filters";
import type { PeopleFilters } from "./people-filters";
import { peopleQuery } from "../people-queries";
import { TAB_DEFINITIONS, matchesFilters } from "./people-tabs";
import { PersonRow } from "./person-row";

const EMPTY_MESSAGES = {
  students: "Aucun élève ne correspond.",
  tutors: "Aucun tuteur ne correspond.",
  teachers: "Aucun prof ne correspond. Donnez le rôle Prof depuis la fiche d’une personne.",
  team: "Personne dans l’équipe ne correspond.",
  todo: "Rien à traiter : aucun tuteur à valider, personne de suspendu.",
  all: "Personne ne correspond.",
} satisfies Record<(typeof PEOPLE_TABS)[number], string>;

type PeoplePageProps = {
  filters: PeopleFilters;
  onFiltersChange: (filters: PeopleFilters) => void;
};

/** Everyone, in tabs by population, with the few filters each tab needs and actions on a selection. */
export function PeoplePage({ filters, onFiltersChange }: PeoplePageProps) {
  const people = useQuery(peopleQuery);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const tab = filters.tab ?? "students";

  const shown = useMemo(
    () => people.data?.filter((person) => matchesFilters(person, filters)) ?? [],
    [people.data, filters],
  );

  const counts = useMemo(
    () =>
      new Map(
        TAB_DEFINITIONS.map((definition) => [
          definition.value,
          people.data?.filter(definition.includes).length,
        ]),
      ),
    [people.data],
  );

  const isAllSelected = shown.length > 0 && shown.every((person) => selected.has(person.id));

  function toggle(id: string, isOn: boolean) {
    const next = new Set(selected);

    if (isOn) {
      next.add(id);
    } else {
      next.delete(id);
    }

    setSelected(next);
  }

  return (
    <Page
      actions={
        selected.size > 0 ? (
          <BulkActions onDone={() => setSelected(new Set())} userIds={[...selected]} />
        ) : (
          <div className="flex flex-wrap gap-2">
            {people.data && <ImportPeopleDialog people={people.data} />}
            <NewPersonDialog />
          </div>
        )
      }
      hint="Les élèves, les tuteurs et l’équipe : ouvrez une fiche pour la modifier, ou sélectionnez plusieurs personnes pour agir sur toutes."
      title="Personnes"
    >
      <PageTabs
        onChange={(nextTab) => {
          // Each tab has its own filters: only the search carries over.
          onFiltersChange({ tab: nextTab, q: filters.q });

          setSelected(new Set());
        }}
        tabs={TAB_DEFINITIONS.map((definition) => ({
          value: definition.value,
          label: definition.label,
          count: counts.get(definition.value),
        }))}
        value={tab}
      />
      <PeopleFilterBar
        filters={filters}
        onChange={(change) => onFiltersChange({ ...filters, ...change })}
      />
      {people.isPending && <LoadingRows count={8} />}
      {people.isError && <ErrorState error={people.error} onRetry={() => void people.refetch()} />}
      {people.data && (
        <Section
          action={
            shown.length > 0 && (
              <div className="flex flex-wrap gap-1">
                <ExportPeopleButton people={shown} />
                <Button
                  onClick={() =>
                    setSelected(
                      isAllSelected ? new Set() : new Set(shown.map((person) => person.id)),
                    )
                  }
                  size="sm"
                  variant="ghost"
                >
                  {isAllSelected ? "Tout désélectionner" : "Tout sélectionner"}
                </Button>
              </div>
            )
          }
          isFlush
          title={formatCountOf(shown.length, "personne")}
        >
          {shown.length === 0 && (
            <p className="px-4 py-3 text-muted-foreground">{EMPTY_MESSAGES[tab]}</p>
          )}
          <VirtualRows
            className="divide-y"
            renderRow={(person) => (
              <PersonRow
                isSelected={selected.has(person.id)}
                onSelectedChange={(isOn) => toggle(person.id, isOn)}
                person={person}
              />
            )}
            rowKey={(person) => person.id}
            rows={shown}
          />
        </Section>
      )}
    </Page>
  );
}
