import { useQuery } from "@tanstack/react-query";

import { useSession } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";

import type { EXCHANGES_TABS, ExchangesSearch } from "./exchanges-search";
import { TeamConversationsPanel } from "./team-conversations-panel";
import { teamConversationsQuery, teamReportsQuery } from "./team-queries";
import { TeamReportsPanel } from "./team-reports-panel";

type ExchangesTab = (typeof EXCHANGES_TABS)[number];

type ExchangesPageProps = {
  search: ExchangesSearch;
  onSearchChange: (search: ExchangesSearch) => void;
};

/** What people write: questions to the team, reported problems, then every conversation to read. */
export function ExchangesPage({ search, onSearchChange }: ExchangesPageProps) {
  const { features } = useSession();
  const reports = useQuery({ ...teamReportsQuery, enabled: features.reports });
  const openReports = reports.data?.filter((report) => report.status === "open").length;

  const awaiting = useQuery({
    ...teamConversationsQuery({ type: "support", state: "awaiting" }),
    enabled: features.supportChat,
  });

  const tabs: ReadonlyArray<{
    value: ExchangesTab;
    label: string;
    count?: number;
    hint?: string;
  }> = [
    ...(features.supportChat
      ? [
          {
            value: "support" as const,
            label: "Support",
            count: awaiting.data?.length,
            hint: "Les questions que les élèves et les tuteurs envoient à l’équipe. Vous répondez ici, signé de votre nom.",
          },
        ]
      : []),
    ...(features.reports
      ? [{ value: "signalements" as const, label: "Signalements", count: openReports }]
      : []),
    {
      value: "conversations",
      label: "Conversations",
      hint: "Toutes les conversations des séances, des groupes, entre élèves et avec l’équipe. Un message que vous y écrivez est signé de votre nom.",
    },
  ];

  const tab =
    tabs.find((candidate) => candidate.value === search.onglet)?.value ??
    tabs[0]?.value ??
    "conversations";

  return (
    <Page title="Échanges">
      <PageTabs onChange={(onglet) => onSearchChange({ onglet })} tabs={tabs} value={tab} />
      {tab === "support" && (
        <TeamConversationsPanel isSupportInbox onSearchChange={onSearchChange} search={search} />
      )}
      {tab === "signalements" && <TeamReportsPanel />}
      {tab === "conversations" && (
        <TeamConversationsPanel onSearchChange={onSearchChange} search={search} />
      )}
    </Page>
  );
}
