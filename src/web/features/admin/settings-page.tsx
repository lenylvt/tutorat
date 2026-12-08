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

  const tabs: ReadonlyArray<{ value: SettingsTab; label: string; hint: string }> = [
    {
      value: "regles",
      label: "Règles et fonctions",
      hint: "Chaque changement est enregistré tout de suite et noté dans le journal.",
    },
    ...(isAdmin
      ? [
          {
            value: "journal" as const,
            label: "Journal",
            hint: "Seul l’admin voit le journal. Rien n’y est modifiable.",
          },
        ]
      : []),
    {
      value: "annee",
      label: "Fin d’année",
      hint: "À faire une fois, après le dernier jour de cours.",
    },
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
