import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckIcon } from "lucide-react";

import { LessonLink, PersonLink } from "@/web/features/links";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { formatDateTime } from "@/web/lib/format";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { toastError } from "@/web/lib/toast-error";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { teamReportsQuery } from "./team-queries";

/** Problems reported from lessons: read only by the team, marked done by hand. */
export function TeamReportsPage() {
  const queryClient = useQueryClient();
  const reports = useQuery(teamReportsQuery);

  const resolve = useMutation({
    mutationFn: async (id: string) =>
      call(api.api.team.lists.reports[":id"].resolve.$post({ param: { id } })),
    onMutate: async (id) => {
      await queryClient.cancelQueries(teamReportsQuery);

      const previous = queryClient.getQueryData(teamReportsQuery.queryKey);

      queryClient.setQueryData(teamReportsQuery.queryKey, (current) =>
        current?.map((report) =>
          report.id === id ? { ...report, status: "resolved" as const } : report,
        ),
      );

      return { previous };
    },
    onError: (error, id, context) => {
      queryClient.setQueryData(teamReportsQuery.queryKey, context?.previous);

      toastError(error, () => resolve.mutate(id));
    },
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["team"] }),
  });

  const open = reports.data?.filter((report) => report.status === "open") ?? [];
  const done = reports.data?.filter((report) => report.status !== "open") ?? [];

  return (
    <Page title="Signalements">
      {reports.isPending && <LoadingRows count={4} />}
      {reports.isError && (
        <ErrorState error={reports.error} onRetry={() => void reports.refetch()} />
      )}
      {reports.data &&
        [
          { title: "À traiter", rows: open },
          { title: "Traités", rows: done },
        ].map((group) => (
          <Section isFlush key={group.title} title={group.title}>
            {group.rows.length === 0 && (
              <p className="px-4 py-3 text-muted-foreground">Aucun signalement.</p>
            )}
            {group.rows.map((report) => (
              <div className="flex items-start gap-3 px-4 py-3" key={report.id}>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <PersonLink id={report.authorId} name={report.authorName} />
                    <span className="text-muted-foreground text-sm">
                      {formatDateTime(report.createdAt)}
                    </span>
                    {report.lessonId && (
                      <LessonLink id={report.lessonId}>Voir la séance</LessonLink>
                    )}
                  </span>
                  <p className="whitespace-pre-wrap">{report.body}</p>
                </div>
                {report.status === "open" ? (
                  <Button onClick={() => resolve.mutate(report.id)} size="sm" variant="outline">
                    <CheckIcon aria-hidden="true" />
                    Traité
                  </Button>
                ) : (
                  <Badge variant="secondary">Traité</Badge>
                )}
              </div>
            ))}
          </Section>
        ))}
    </Page>
  );
}
