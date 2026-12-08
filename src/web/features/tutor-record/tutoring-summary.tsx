import { queryOptions, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { formatCount } from "@/web/lib/format";
import { Section } from "@/web/lib/screen/section";
import { ErrorState } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";
import { Skeleton } from "@/web/lib/ui/skeleton";

import { formatMinutes } from "./format-minutes";

// Under "lessons": a cancelled or ended lesson re-reads it with the rest.
const summaryQuery = queryOptions({
  queryKey: ["lessons", "tutoring-summary"],
  queryFn: async () => call(api.api.tutor.summary.$get()),
});

/** On the profile: the hours a tutor has given this school year. */
export function TutoringSummary() {
  const summary = useQuery(summaryQuery);

  const rows = summary.data
    ? [
        { label: "Heures données", value: formatMinutes(summary.data.minutes) },
        { label: "Séances", value: formatCount(summary.data.lessonCount) },
        { label: "Élèves aidés", value: formatCount(summary.data.studentCount) },
      ]
    : null;

  return (
    <Section
      action={
        summary.data && summary.data.lessonCount > 0 ? (
          <Button render={<Link to="/profil/attestation" />} size="sm" variant="ghost">
            Attestation
          </Button>
        ) : undefined
      }
      description={
        summary.data?.yearLabel
          ? `Année ${summary.data.yearLabel}, séances terminées avec au moins un élève.`
          : undefined
      }
      isFlush
      title="Mon tutorat"
    >
      {summary.isError && (
        <div className="px-4 py-3">
          <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
        </div>
      )}
      {summary.data?.lessonCount === 0 && (
        <p className="px-4 py-3 text-muted-foreground">
          Vos heures apparaîtront ici après votre première séance.
        </p>
      )}
      {rows && summary.data?.lessonCount !== 0
        ? rows.map((row) => (
            <div className="flex items-center justify-between gap-3 px-4 py-2.5" key={row.label}>
              <span>{row.label}</span>
              <span className="text-muted-foreground tabular-nums">{row.value}</span>
            </div>
          ))
        : summary.isPending &&
          ["hours", "lessons", "students"].map((key) => (
            <div className="flex items-center justify-between gap-3 px-4 py-2.5" key={key}>
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-10" />
            </div>
          ))}
    </Section>
  );
}
