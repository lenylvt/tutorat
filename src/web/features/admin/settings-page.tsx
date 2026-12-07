import { useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";

import { ArchivePanel } from "./archive-panel";
import { JournalPanel } from "./journal-panel";
import { RulesPanel } from "./rules-panel";
import type { SettingsTab } from "./settings-search";

type SettingsPageProps = {
  tab: SettingsTab | undefined;
  onTabChange: (tab: SettingsTab) => void;
};

/** How the tutoring runs: its rules and features, the journal (admin only) and the end of the year. */
export function SettingsPage({ tab, onTabChange }: SettingsPageProps) {
  const isAdmin = useViewer().roles.includes("admin");

  const tabs: ReadonlyArray<{ value: SettingsTab; label: string }> = [
    { value: "regles", label: "Règles et fonctions" },
    ...(isAdmin ? [{ value: "journal" as const, label: "Journal" }] : []),
    { value: "annee", label: "Fin d’année" },
  ];

  const shown = tabs.find((candidate) => candidate.value === tab)?.value ?? "regles";

  return (
    <Page title="Réglages">
      <PageTabs onChange={onTabChange} tabs={tabs} value={shown} />
      {shown === "regles" && <RulesPanel />}
      {shown === "journal" && <JournalPanel />}
      {shown === "annee" && <ArchivePanel />}
    </Page>
  );
}
