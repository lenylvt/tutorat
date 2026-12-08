import type { Features, Settings } from "@/shared/settings";
import { sessionQuery } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastSuccess } from "@/web/lib/toast-error";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

const plural = (count: number, one: string, many: string) =>
  `${new Intl.NumberFormat("fr-FR").format(count)} ${count > 1 ? many : one}`;

// A switch that changes who may ask or tutor says whom it changed.
function roleChangeLines(summary: {
  studentsAdded: number;
  studentsRemoved: number;
  requestsCancelled: number;
  tutorsRemoved: number;
}) {
  return [
    summary.studentsAdded > 0 &&
      `${plural(summary.studentsAdded, "terminale peut", "terminales peuvent")} maintenant demander de l’aide.`,
    summary.studentsRemoved > 0 &&
      `${plural(summary.studentsRemoved, "terminale ne peut", "terminales ne peuvent")} plus demander d’aide.`,
    summary.requestsCancelled > 0 &&
      `${plural(summary.requestsCancelled, "demande en attente annulée", "demandes en attente annulées")}.`,
    summary.tutorsRemoved > 0 &&
      `${plural(summary.tutorsRemoved, "première n’est", "premières ne sont")} plus tuteur.`,
  ].filter((line) => typeof line === "string");
}

/** Settings and feature switches live in the session every page reads: a change shows everywhere at once. */
export function useSessionConfig() {
  const settings = useOptimisticMutation({
    queryKey: sessionQuery.queryKey,
    mutationFn: async (next: Settings) => call(api.api.team.config.settings.$put({ json: next })),
    apply: (current, next) => ({ ...current, settings: next }),
    invalidate: [sessionQuery.queryKey, ["team", "dashboard"]],
  });

  const features = useOptimisticMutation({
    queryKey: sessionQuery.queryKey,
    mutationFn: async (next: Features) => call(api.api.team.config.features.$put({ json: next })),
    apply: (current, next) => ({ ...current, features: next }),
    invalidate: [sessionQuery.queryKey, ["team"]],
    onSuccess: (summary) => {
      const lines = roleChangeLines(summary);

      if (lines.length > 0) {
        toastSuccess("Rôles mis à jour", lines.join(" "));
      }
    },
  });

  return { settings, features };
}
