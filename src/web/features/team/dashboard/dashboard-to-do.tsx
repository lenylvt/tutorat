import { Link } from "@tanstack/react-router";

import { ChapterLink, PersonLink } from "@/web/features/links";
import { formatAgo } from "@/web/lib/format";
import { Section } from "@/web/lib/screen/section";
import { Button } from "@/web/lib/ui/button";

import { AlertGroup } from "./alert-group";
import type { AlertKind } from "./alert-kind";
import { AlertRow } from "./alert-row";
import type { Dashboard } from "./dashboard-query";
import { RoomPendingSection } from "./room-pending-section";

function groupByKind(alerts: Dashboard["alerts"]) {
  const groups = new Map<AlertKind, Dashboard["alerts"]>();

  for (const alert of alerts) {
    groups.set(alert.kind, [...(groups.get(alert.kind) ?? []), alert]);
  }

  return [...groups];
}

/** What the team must handle: lessons to place, the open alerts and the requests still without a tutor. */
export function DashboardToDo({ overview }: { overview: Dashboard }) {
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      {overview.roomPending.length > 0 && <RoomPendingSection lessons={overview.roomPending} />}
      <Section isFlush title="Alertes">
        {overview.alerts.length === 0 && (
          <p className="px-4 py-3 text-muted-foreground">Rien à traiter.</p>
        )}
        {groupByKind(overview.alerts).map(([kind, alerts]) => {
          const [only] = alerts;

          return alerts.length === 1 && only ? (
            <AlertRow alert={only} key={only.id} />
          ) : (
            <AlertGroup alerts={alerts} key={kind} kind={kind} />
          );
        })}
      </Section>
      <Section
        action={
          <Button
            render={<Link search={{ onglet: "demandes", statut: "open" }} to="/equipe/activite" />}
            size="sm"
            variant="ghost"
          >
            Toutes les demandes
          </Button>
        }
        hint="Les demandes encore sans tuteur, les plus anciennes en premier."
        isFlush
        title="Demandes sans tuteur"
      >
        {overview.unanswered.length === 0 && (
          <p className="px-4 py-3 text-muted-foreground">
            Toutes les demandes ont trouvé un tuteur.
          </p>
        )}
        {overview.unanswered.map((request) => (
          <div className="flex flex-col gap-0.5 px-4 py-3" key={request.id}>
            <span>
              <PersonLink id={request.studentId} name={request.studentName} />
              {request.classCode && (
                <span className="text-muted-foreground"> ({request.classCode})</span>
              )}
            </span>
            <span className="text-muted-foreground text-sm">
              {request.subjectName} ·{" "}
              <ChapterLink id={request.chapterId} title={request.chapterTitle} /> ·{" "}
              {formatAgo(request.createdAt)}
            </span>
          </div>
        ))}
      </Section>
    </div>
  );
}
