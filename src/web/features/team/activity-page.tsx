import { useSession } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";

import type { ACTIVITY_TABS, ActivitySearch } from "./activity-search";
import { TeamGroupsPanel } from "./team-groups-panel";
import { TeamLessonsPanel } from "./team-lessons-panel";
import { TeamRequestsPanel } from "./team-requests-panel";

type ActivityTab = (typeof ACTIVITY_TABS)[number];

type ActivityPageProps = {
  search: ActivitySearch;
  onSearchChange: (search: ActivitySearch) => void;
};

/** What happens in the tutoring: lessons by day, requests by status, regular groups. */
export function ActivityPage({ search, onSearchChange }: ActivityPageProps) {
  const { features } = useSession();

  const tabs: ReadonlyArray<{ value: ActivityTab; label: string }> = [
    { value: "seances", label: "Séances" },
    { value: "demandes", label: "Demandes" },
    ...(features.groups ? [{ value: "groupes" as const, label: "Groupes" }] : []),
  ];

  const tab = tabs.find((candidate) => candidate.value === search.onglet)?.value ?? "seances";

  return (
    <Page hint="Les séances, les demandes d’aide et les groupes du lycée." title="Activité">
      <PageTabs onChange={(onglet) => onSearchChange({ onglet })} tabs={tabs} value={tab} />
      {tab === "seances" && (
        <TeamLessonsPanel
          onStatusChange={(etat) => onSearchChange({ ...search, etat })}
          onTextChange={(q) => onSearchChange({ ...search, q: q === "" ? undefined : q })}
          date={search.jour}
          onDateChange={(jour) => onSearchChange({ ...search, jour })}
          status={search.etat}
          text={search.q ?? ""}
        />
      )}
      {tab === "demandes" && (
        <TeamRequestsPanel
          onStatusChange={(statut) => onSearchChange({ ...search, statut })}
          status={search.statut}
        />
      )}
      {tab === "groupes" && <TeamGroupsPanel />}
    </Page>
  );
}
