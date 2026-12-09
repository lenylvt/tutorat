import { Link } from "@tanstack/react-router";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { auditLabel } from "@/web/lib/audit-labels";
import { formatDateTime, formatShortDay } from "@/web/lib/format";
import { Section } from "@/web/lib/screen/section";
import { toastSuccess } from "@/web/lib/toast-error";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { EditSuspensionDialog } from "./edit-suspension-dialog";
import { personQuery } from "./people-queries";
import type { PersonFile } from "./people-queries";
import { Nothing } from "./nothing";

function Suspensions({ file }: { file: PersonFile }) {
  const lift = useOptimisticMutation({
    queryKey: personQuery(file.person.id).queryKey,
    mutationFn: async (suspensionId: string) =>
      call(
        api.api.team.people[":id"].suspensions[":suspensionId"].lift.$post({
          param: { id: file.person.id, suspensionId },
        }),
      ),
    apply: (current, suspensionId) => {
      const suspensions = current.suspensions.map((row) =>
        row.suspension.id === suspensionId
          ? { ...row, suspension: { ...row.suspension, liftedAt: new Date().toISOString() } }
          : row,
      );

      const isStillSuspended = suspensions.some(({ suspension }) => !suspension.liftedAt);

      return {
        ...current,
        suspensions,
        person: isStillSuspended ? current.person : { ...current.person, suspension: null },
      };
    },
    invalidate: [["team", "people"]],
    onSuccess: () => toastSuccess("Suspension levée"),
  });

  return (
    <Section isFlush title="Suspensions">
      {file.suspensions.length === 0 && <Nothing>Aucune suspension.</Nothing>}
      {file.suspensions.map(({ suspension, createdByName }) => (
        <div className="flex flex-col gap-1 px-4 py-3" key={suspension.id}>
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={suspension.liftedAt ? "secondary" : "warning"}>
              Suspension
              {suspension.endsOn && ` jusqu’au ${formatShortDay(suspension.endsOn)}`}
            </Badge>
            <span className="text-muted-foreground text-sm">
              par {createdByName} · {formatDateTime(suspension.createdAt)}
              {suspension.liftedAt && " · levée"}
            </span>
          </span>
          <p>Raison interne : {suspension.internalReason}</p>
          <p className="text-muted-foreground">Message : {suspension.messageToUser}</p>
          {!suspension.liftedAt && (
            <div className="flex flex-wrap gap-1">
              <Button onClick={() => lift.mutate(suspension.id)} size="sm" variant="outline">
                Lever la suspension
              </Button>
              <EditSuspensionDialog personId={file.person.id} suspension={suspension} />
            </div>
          )}
        </div>
      ))}
    </Section>
  );
}

/** What the team watches: suspensions, cancellations, written reports and its own actions. */
export function PersonTracking({ file }: { file: PersonFile }) {
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <Suspensions file={file} />
      <Section isFlush title="Annulations">
        {file.cancellations.length === 0 && <Nothing>Aucune annulation.</Nothing>}
        {file.cancellations.map((cancellation) => (
          <div className="flex flex-col px-4 py-2.5" key={cancellation.id}>
            <span>
              {formatDateTime(cancellation.createdAt)}
              {cancellation.lessonId && (
                <>
                  {" · "}
                  <Link
                    className="underline-offset-4 hover:underline"
                    params={{ lessonId: cancellation.lessonId }}
                    to="/seances/$lessonId"
                  >
                    la séance
                  </Link>
                </>
              )}
            </span>
            {cancellation.note && (
              <span className="text-muted-foreground">« {cancellation.note} »</span>
            )}
          </div>
        ))}
      </Section>
      <Section isFlush title="Signalements écrits">
        {file.reports.length === 0 && <Nothing>Aucun signalement.</Nothing>}
        {file.reports.map((report) => (
          <div className="flex flex-col px-4 py-2.5" key={report.id}>
            <span className="text-muted-foreground text-sm">
              {formatDateTime(report.createdAt)}
            </span>
            <p className="whitespace-pre-wrap">{report.body}</p>
          </div>
        ))}
      </Section>
      <Section isFlush title="Journal de l’équipe">
        {file.journal.length === 0 && <Nothing>Aucune action de l’équipe.</Nothing>}
        {file.journal.map(({ entry, actorName }) => (
          <div className="flex items-center justify-between gap-2 px-4 py-2.5" key={entry.id}>
            <span>
              {auditLabel(entry.action)}
              {actorName && <span className="text-muted-foreground"> · {actorName}</span>}
            </span>
            <span className="shrink-0 text-muted-foreground text-sm">
              {formatDateTime(entry.createdAt)}
            </span>
          </div>
        ))}
      </Section>
    </div>
  );
}
