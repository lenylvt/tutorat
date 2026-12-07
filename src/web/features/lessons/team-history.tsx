import { PersonLink } from "@/web/features/links";
import { formatDateTime } from "@/web/lib/format";
import { Section } from "@/web/lib/screen/section";
import { Badge } from "@/web/lib/ui/badge";

import type { LessonDetail } from "./lesson-queries";

/** What only the team sees: every cancellation and report on the lesson. */
export function TeamHistory({ history }: { history: NonNullable<LessonDetail["team"]> }) {
  return (
    <Section description="Visible seulement par l’équipe." title="Historique">
      <div className="flex flex-col gap-3">
        {history.cancellations.length === 0 && history.reports.length === 0 && (
          <p className="text-muted-foreground">Ni annulation ni signalement.</p>
        )}
        {history.cancellations.map((cancellation) => (
          <p key={cancellation.id}>
            <PersonLink id={cancellation.userId} name={cancellation.userName} /> a annulé ·{" "}
            {formatDateTime(cancellation.createdAt)}
            {cancellation.note && (
              <span className="block text-muted-foreground">« {cancellation.note} »</span>
            )}
          </p>
        ))}
        {history.reports.map((report) => (
          <div className="flex flex-col gap-1" key={report.id}>
            <p className="flex flex-wrap items-center gap-2">
              Signalement de <PersonLink id={report.authorId} name={report.authorName} /> ·{" "}
              {formatDateTime(report.createdAt)}
              <Badge variant={report.status === "open" ? "warning" : "secondary"}>
                {report.status === "open" ? "À traiter" : "Traité"}
              </Badge>
            </p>
            <p className="whitespace-pre-wrap text-muted-foreground">{report.body}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
