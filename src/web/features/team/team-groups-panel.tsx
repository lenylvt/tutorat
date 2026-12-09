import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { GroupLink, PersonLink } from "@/web/features/links";
import { matchesText } from "@/web/lib/matches-text";
import { Panel } from "@/web/lib/screen/panel";
import { ActForPickerDialog } from "@/web/features/act-for";
import { SearchInput } from "@/web/lib/controls/search-input";
import { formatCountOf } from "@/web/lib/format";
import { Section } from "@/web/lib/screen/section";
import { Toolbar } from "@/web/lib/screen/toolbar";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";

import { teamGroupsQuery } from "./team-queries";

export function TeamGroupsPanel() {
  const groups = useQuery(teamGroupsQuery);
  const [text, setText] = useState("");

  const shown =
    groups.data?.filter((group) =>
      matchesText(text, group.name, group.tutorName, group.subjectName),
    ) ?? [];

  return (
    <Panel>
      <Toolbar
        actions={
          <ActForPickerDialog
            description="Choisissez le tuteur : sa page de création de groupe s’ouvre, et vous la remplissez pour lui."
            label="Nouveau groupe"
            path="/groupes/nouveau"
            role="tutor"
          />
        }
      >
        <SearchInput label="Groupe, tuteur, matière" onChange={setText} value={text} />
      </Toolbar>
      {groups.isPending && <LoadingRows count={5} />}
      {groups.isError && <ErrorState error={groups.error} onRetry={() => void groups.refetch()} />}
      {groups.data && (
        <Section isFlush title={formatCountOf(shown.length, "groupe")}>
          {shown.length === 0 && (
            <p className="px-4 py-3 text-muted-foreground">Aucun groupe ne correspond.</p>
          )}
          {shown.map((group) => (
            <div className="flex items-center gap-3 px-4 py-3" key={group.id}>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <GroupLink id={group.id} name={group.name} />
                <span className="text-muted-foreground text-sm">
                  {group.subjectName} · <PersonLink id={group.tutorId} name={group.tutorName} /> ·{" "}
                  {formatCountOf(group.memberCount, "élève")}
                </span>
              </div>
              {group.archivedAt && <Badge variant="secondary">Fermé</Badge>}
            </div>
          ))}
        </Section>
      )}
    </Panel>
  );
}
