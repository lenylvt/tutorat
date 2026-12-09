import { Link } from "@tanstack/react-router";

import { CheckIcon } from "@/web/lib/icons";
import { formatAgo } from "@/web/lib/format";
import { Button } from "@/web/lib/ui/button";

import { AlertKindBadge } from "./alert-kind-badge";
import type { Dashboard } from "./dashboard-query";
import { useResolveAlerts } from "./use-resolve-alerts";

type Alert = Dashboard["alerts"][number];

function AlertTarget({ alert }: { alert: Alert }) {
  const className = "font-medium underline-offset-4 hover:underline";

  if (alert.targetType === "user") {
    return (
      <Link
        className={className}
        params={{ userId: alert.targetId }}
        to="/equipe/personnes/$userId"
      >
        Ouvrir la fiche
      </Link>
    );
  }

  if (alert.kind === "report") {
    return (
      <Link className={className} search={{ onglet: "signalements" }} to="/equipe/echanges">
        Voir les signalements
      </Link>
    );
  }

  if (alert.kind === "room_full") {
    return (
      <Link className={className} to="/equipe/planning">
        Ouvrir le planning
      </Link>
    );
  }

  return (
    <Link
      className={className}
      search={{ onglet: "demandes", statut: "open" }}
      to="/equipe/activite"
    >
      Attribuer depuis les demandes en attente
    </Link>
  );
}

/** One alert: what happened, a link to it, and "Traité" to put it away. */
export function AlertRow({ alert, isGrouped = false }: { alert: Alert; isGrouped?: boolean }) {
  const resolve = useResolveAlerts();

  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          {!isGrouped && <AlertKindBadge kind={alert.kind} />}
          <span className="text-muted-foreground text-xs">{formatAgo(alert.createdAt)}</span>
        </span>
        <p>{alert.body}</p>
        <AlertTarget alert={alert} />
      </div>
      <Button onClick={() => resolve.mutate([alert.id])} size="sm" variant="outline">
        <CheckIcon aria-hidden="true" />
        Traité
      </Button>
    </div>
  );
}
