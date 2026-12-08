import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CheckIcon } from "@/web/lib/icons";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { formatAgo } from "@/web/lib/format";
import { toastError } from "@/web/lib/toast-error";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { dashboardQuery } from "./dashboard-query";

type Alert = {
  id: string;
  kind: "request_unanswered" | "report" | "room_full" | "tutor_pending";
  targetType: string;
  targetId: string;
  body: string;
  createdAt: string;
};

const KIND_LABELS = {
  request_unanswered: "Demande sans réponse",
  report: "Signalement",
  room_full: "Salle pleine",
  tutor_pending: "Tuteur à valider",
} satisfies Record<Alert["kind"], string>;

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
      Voir les demandes
    </Link>
  );
}

/** One alert: what happened, a link to it, and "Traité" to put it away. */
export function AlertRow({ alert }: { alert: Alert }) {
  const queryClient = useQueryClient();

  const resolve = useMutation({
    mutationFn: async () =>
      call(api.api.team.dashboard.alerts[":id"].resolve.$post({ param: { id: alert.id } })),
    onMutate: async () => {
      await queryClient.cancelQueries(dashboardQuery);

      const previous = queryClient.getQueryData(dashboardQuery.queryKey);

      queryClient.setQueryData(dashboardQuery.queryKey, (current) =>
        current
          ? { ...current, alerts: current.alerts.filter((candidate) => candidate.id !== alert.id) }
          : current,
      );

      return { previous };
    },
    onError: (error, _input, context) => {
      queryClient.setQueryData(dashboardQuery.queryKey, context?.previous);

      toastError(error, () => resolve.mutate());
    },
    onSettled: async () => queryClient.invalidateQueries(dashboardQuery),
  });

  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <Badge
            variant={alert.kind === "report" || alert.kind === "room_full" ? "warning" : "info"}
          >
            {KIND_LABELS[alert.kind]}
          </Badge>
          <span className="text-muted-foreground text-xs">{formatAgo(alert.createdAt)}</span>
        </span>
        <p>{alert.body}</p>
        <AlertTarget alert={alert} />
      </div>
      <Button onClick={() => resolve.mutate()} size="sm" variant="outline">
        <CheckIcon aria-hidden="true" />
        Traité
      </Button>
    </div>
  );
}
