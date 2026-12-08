import { useState } from "react";

import { CheckIcon } from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";

import { ALERT_KIND_LABELS } from "./alert-kind";
import type { AlertKind } from "./alert-kind";
import { AlertKindBadge } from "./alert-kind-badge";
import { AlertRow } from "./alert-row";
import type { Dashboard } from "./dashboard-query";
import { useResolveAlerts } from "./use-resolve-alerts";

const SHOWN_AT_FIRST = 3;

type AlertGroupProps = {
  kind: AlertKind;
  alerts: Dashboard["alerts"];
};

/** Alerts of one kind under one header, so a busy day reads as a count and clears in one click. */
export function AlertGroup({ kind, alerts }: AlertGroupProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const resolve = useResolveAlerts();

  const shown = isExpanded ? alerts : alerts.slice(0, SHOWN_AT_FIRST);
  const hiddenCount = alerts.length - shown.length;

  return (
    <div aria-label={ALERT_KIND_LABELS[kind]} className="flex flex-col" role="group">
      <div className="flex items-center gap-2 px-4 pt-3">
        <AlertKindBadge kind={kind} />
        <span className="text-muted-foreground text-xs tabular-nums">{alerts.length} alertes</span>
        <Button
          className="ms-auto"
          onClick={() => resolve.mutate(alerts.map((alert) => alert.id))}
          size="sm"
          variant="outline"
        >
          <CheckIcon aria-hidden="true" />
          Tout traiter
        </Button>
      </div>
      {shown.map((alert) => (
        <AlertRow alert={alert} isGrouped key={alert.id} />
      ))}
      {hiddenCount > 0 && (
        <Button
          className="mx-2 mb-2 self-start"
          onClick={() => setIsExpanded(true)}
          size="sm"
          variant="ghost"
        >
          Voir les {hiddenCount} autres
        </Button>
      )}
    </div>
  );
}
