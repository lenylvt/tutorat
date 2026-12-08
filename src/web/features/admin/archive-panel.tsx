import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { LEVEL_LABELS, NEXT_LEVEL } from "@/shared/levels";
import type { Level } from "@/shared/levels";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { formatCount } from "@/web/lib/format";
import { Panel } from "@/web/lib/screen/panel";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";

const archiveQuery = {
  queryKey: ["team", "archive"],
  queryFn: async () => call(api.api.team.archive.$get()),
};

const PROMOTED: Array<Level> = ["2nde", "1re", "tle"];

/** End of year, in one place: what goes, what stays, and a typed confirmation instead of a click. */
export function ArchivePanel() {
  const queryClient = useQueryClient();
  const summary = useQuery(archiveQuery);
  const [confirmation, setConfirmation] = useState("");

  const archive = useMutation({
    mutationFn: async () => call(api.api.team.archive.$post({ json: { confirmation } })),
    onSuccess: () => {
      toastSuccess(
        "Année archivée",
        "Les élèves passent au niveau suivant et choisiront leur classe à leur prochaine visite.",
      );

      setConfirmation("");
    },
    onError: (error) => toastError(error),
    onSettled: async () => queryClient.invalidateQueries(),
  });

  const yearSummary = summary.data;

  return (
    <Panel description="À faire une fois, après le dernier jour de cours.">
      {summary.isPending && <LoadingRows count={4} />}
      {summary.isError && (
        <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
      )}
      {yearSummary && yearSummary.yearLabel === null && (
        <Section title="Aucune année en cours">
          <p className="text-muted-foreground">
            Créez ou choisissez l’année en cours dans Calendrier avant d’archiver.
          </p>
        </Section>
      )}
      {yearSummary && yearSummary.yearLabel !== null && (
        <>
          <Section title="Ce qui se passe">
            <ul className="flex list-disc flex-col gap-1.5 ps-5 tabular-nums">
              <li>{formatCount(yearSummary.files)} fichiers supprimés définitivement.</li>
              <li>
                {formatCount(yearSummary.lessons)} séances, {formatCount(yearSummary.conversations)}{" "}
                conversations et {formatCount(yearSummary.reports)} signalements archivés : l’équipe
                les garde, les élèves ne les voient plus.
              </li>
              {PROMOTED.map((level) => (
                <li key={level}>
                  {formatCount(yearSummary.students[level] ?? 0)} en {LEVEL_LABELS[level]} passent
                  en {LEVEL_LABELS[NEXT_LEVEL[level]]}.
                </li>
              ))}
              <li>Chacun choisira sa nouvelle classe à sa prochaine visite.</li>
            </ul>
          </Section>
          <Section title="Confirmer">
            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();

                archive.mutate();
              }}
            >
              <Field>
                <FieldLabel>Tapez « {yearSummary.yearLabel} » pour confirmer</FieldLabel>
                <Input
                  autoComplete="off"
                  onChange={(event) => setConfirmation(event.target.value)}
                  value={confirmation}
                />
                <FieldDescription>
                  Les fichiers supprimés ne peuvent pas être récupérés.
                </FieldDescription>
              </Field>
              <Button
                className="self-start"
                disabled={confirmation !== yearSummary.yearLabel || archive.isPending}
                type="submit"
                variant="destructive"
              >
                {archive.isPending ? "Archivage…" : `Archiver ${yearSummary.yearLabel}`}
              </Button>
            </form>
          </Section>
        </>
      )}
    </Panel>
  );
}
