import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ScrollTextIcon } from "@/web/lib/icons";
import { useState } from "react";

import { ChapterLink, GroupLink, LessonLink, PersonLink, RoomLink } from "@/web/features/links";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { auditLabel } from "@/web/lib/audit-labels";
import { formatCountOf, formatDateTime } from "@/web/lib/format";
import { matchesText } from "@/web/lib/matches-text";
import { Panel } from "@/web/lib/screen/panel";
import { SearchInput } from "@/web/lib/controls/search-input";
import { Section } from "@/web/lib/screen/section";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";

const PAGE_SIZE = 100;

// The newest entries: no cursor yet.
const FIRST_PAGE: number | undefined = undefined;

async function fetchJournal(before: number | undefined) {
  return call(
    api.api.team.config.journal.$get({
      query: before === undefined ? {} : { before: String(before) },
    }),
  );
}

type Entry = Awaited<ReturnType<typeof fetchJournal>>[number];

// The entity links' look, for the two targets only the journal links to.
const TARGET_CLASS = "font-medium underline-offset-4 hover:underline focus-visible:underline";

function Target({ entry }: { entry: Entry }) {
  const id = entry.targetId;

  if (id === null) {
    return null;
  }

  switch (entry.targetType) {
    case "user": {
      return <PersonLink id={id} name="la fiche" />;
    }
    case "chapter": {
      return <ChapterLink id={id} title="le chapitre" />;
    }
    case "room": {
      return <RoomLink id={id} name="la salle" />;
    }
    case "lesson": {
      return <LessonLink id={id}>la séance</LessonLink>;
    }
    case "group": {
      return <GroupLink id={id} name="le groupe" />;
    }
    case "request": {
      return (
        <Link className={TARGET_CLASS} params={{ requestId: id }} to="/demandes/$requestId">
          la demande
        </Link>
      );
    }
    case "conversation": {
      return (
        <Link
          className={TARGET_CLASS}
          params={{ conversationId: id }}
          to="/messages/$conversationId"
        >
          la conversation
        </Link>
      );
    }
    default: {
      return null;
    }
  }
}

/** Every change made by the team, newest first: who did what, and what it was before. */
export function JournalPanel() {
  const [text, setText] = useState("");

  const journal = useInfiniteQuery({
    queryKey: ["team", "journal"],
    queryFn: async ({ pageParam }) => fetchJournal(pageParam),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (lastPage) => {
      const last = lastPage.at(-1);

      return lastPage.length < PAGE_SIZE || last === undefined
        ? undefined
        : new Date(last.createdAt).getTime();
    },
  });

  const entries = journal.data?.pages.flat() ?? [];

  const shown = entries.filter((entry) =>
    matchesText(text, auditLabel(entry.action), entry.actorName ?? ""),
  );

  return (
    <Panel>
      <SearchInput label="Action ou personne" onChange={setText} value={text} />
      {journal.isPending && <LoadingRows count={8} />}
      {journal.isError && (
        <ErrorState error={journal.error} onRetry={() => void journal.refetch()} />
      )}
      {journal.data && entries.length === 0 && (
        <EmptyState
          description="Les changements de l’équipe apparaîtront ici."
          icon={ScrollTextIcon}
          title="Journal vide"
        />
      )}
      {journal.data && entries.length > 0 && (
        <Section isFlush title={formatCountOf(shown.length, "entrée")}>
          {shown.map((entry) => (
            <details className="group px-4 py-3" key={entry.id}>
              <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-medium">{auditLabel(entry.action)}</span>
                <Target entry={entry} />
                <span className="ms-auto text-muted-foreground text-sm tabular-nums">
                  {entry.actorName ?? "Système"} · {formatDateTime(entry.createdAt)}
                </span>
              </summary>
              <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                {entry.before !== null && (
                  <pre className="overflow-x-auto rounded-md bg-muted p-2">
                    {JSON.stringify(entry.before, null, 2)}
                  </pre>
                )}
                {entry.after !== null && (
                  <pre className="overflow-x-auto rounded-md bg-muted p-2">
                    {JSON.stringify(entry.after, null, 2)}
                  </pre>
                )}
              </div>
            </details>
          ))}
        </Section>
      )}
      {journal.hasNextPage && (
        <Button
          className="self-center"
          disabled={journal.isFetchingNextPage}
          onClick={() => void journal.fetchNextPage()}
          variant="outline"
        >
          {journal.isFetchingNextPage ? "Chargement…" : "Voir les entrées plus anciennes"}
        </Button>
      )}
    </Panel>
  );
}
