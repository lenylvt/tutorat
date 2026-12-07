import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { GroupLink, PersonLink } from "@/web/features/links";
import { matchesText } from "@/web/lib/matches-text";
import { Page } from "@/web/lib/screen/page";
import { SearchInput } from "@/web/lib/controls/search-input";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";

import { teamGroupsQuery } from "./team-queries";

export function TeamGroupsPage() {
  const groups = useQuery(teamGroupsQuery);
  const [text, setText] = useState("");

  const shown =
    groups.data?.filter((group) =>
      matchesText(text, group.name, group.tutorName, group.subjectName),
    ) ?? [];

  return (
    <Page title="Groupes">
      <SearchInput
        className="max-w-sm"
        label="Groupe, tuteur, matière"
        onChange={setText}
        value={text}
      />
      {groups.isPending && <LoadingRows count={5} />}
      {groups.isError && <ErrorState error={groups.error} onRetry={() => void groups.refetch()} />}
      {groups.data && (
        <Section isFlush title={`${shown.length} groupe${shown.length > 1 ? "s" : ""}`}>
          {shown.length === 0 && (
            <p className="px-4 py-3 text-muted-foreground">Aucun groupe ne correspond.</p>
          )}
          {shown.map((group) => (
            <div className="flex items-center gap-3 px-4 py-3" key={group.id}>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <GroupLink id={group.id} name={group.name} />
                <span className="text-muted-foreground text-sm">
                  {group.subjectName} · <PersonLink id={group.tutorId} name={group.tutorName} /> ·{" "}
                  {group.memberCount} élève{group.memberCount > 1 ? "s" : ""}
                </span>
              </div>
              {group.archivedAt && <Badge variant="secondary">Fermé</Badge>}
            </div>
          ))}
        </Section>
      )}
    </Page>
  );
}
