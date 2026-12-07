import { CalendarPanel } from "@/web/features/calendar";
import { ClassesPanel, ProgrammesPanel } from "@/web/features/catalog";
import { RoomsPanel } from "@/web/features/rooms";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";

import type { SCHOOL_TABS, SchoolSearch } from "./school-search";

type SchoolTab = (typeof SCHOOL_TABS)[number];

const TABS: ReadonlyArray<{ value: SchoolTab; label: string }> = [
  { value: "programmes", label: "Programmes" },
  { value: "classes", label: "Classes et langues" },
  { value: "calendrier", label: "Calendrier" },
  { value: "salles", label: "Salles" },
];

type SchoolPageProps = {
  search: SchoolSearch;
  onSearchChange: (search: SchoolSearch) => void;
};

/** The lycée's data the app runs on: programmes, classes, school year and bell schedule, rooms. */
export function SchoolPage({ search, onSearchChange }: SchoolPageProps) {
  const tab = search.onglet ?? "programmes";

  return (
    <Page
      description="Les données du lycée sur lesquelles le tutorat s’appuie."
      title="Établissement"
    >
      <PageTabs onChange={(onglet) => onSearchChange({ onglet })} tabs={TABS} value={tab} />
      {tab === "programmes" && (
        <ProgrammesPanel
          onSearchChange={(next) => onSearchChange({ ...next, onglet: "programmes" })}
          search={search}
        />
      )}
      {tab === "classes" && <ClassesPanel />}
      {tab === "calendrier" && <CalendarPanel />}
      {tab === "salles" && <RoomsPanel />}
    </Page>
  );
}
