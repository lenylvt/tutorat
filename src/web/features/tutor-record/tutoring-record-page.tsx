import { queryOptions, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { formatDay } from "@/shared/calendar/format-day";
import { useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { formatCountOf, formatShortDay } from "@/web/lib/format";
import { CalendarIcon } from "@/web/lib/icons";
import { Page } from "@/web/lib/screen/page";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { todayInParis } from "@/web/lib/today";
import { Button } from "@/web/lib/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/web/lib/ui/table";

import { formatMinutes } from "./format-minutes";

// Under "lessons", like the summary: a lesson that ends or is cancelled re-reads it.
const recordQuery = queryOptions({
  queryKey: ["lessons", "tutoring-record"],
  queryFn: async () => call(api.api.tutor.record.$get()),
});

/** The year's tutoring on one sheet, to print or save as PDF and have the school sign. */
export function TutoringRecordPage() {
  const viewer = useViewer();
  const record = useQuery(recordQuery);
  const [today] = useState(todayInParis);
  const given = record.data && record.data.lessonCount > 0 ? record.data : null;

  return (
    <Page
      actions={
        given ? (
          <Button onClick={() => window.print()} variant="outline">
            Imprimer
          </Button>
        ) : null
      }
      description={record.data?.yearLabel ? `Année ${record.data.yearLabel}` : undefined}
      hint="Imprimez-la ou enregistrez-la en PDF depuis la fenêtre d’impression, puis faites-la signer par la vie scolaire."
      title="Attestation de tutorat"
    >
      {record.isPending && <LoadingRows count={5} />}
      {record.isError && <ErrorState error={record.error} onRetry={() => void record.refetch()} />}
      {record.data && !given && (
        <EmptyState
          description="L’attestation se remplit avec les séances terminées où au moins un élève est venu."
          icon={CalendarIcon}
          title="Aucune séance donnée cette année"
        />
      )}
      {given && (
        <>
          <p className="max-w-prose">
            {viewer.name}
            {viewer.classCode ? ` (${viewer.classCode})` : ""} a donné{" "}
            {formatCountOf(given.lessonCount, "séance")} de tutorat au lycée pendant l’année{" "}
            {given.yearLabel}, soit {formatMinutes(given.minutes)} auprès de{" "}
            {formatCountOf(given.studentCount, "élève")}.
          </p>
          <Table variant="card">
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Matière</TableHead>
                <TableHead>Sujet</TableHead>
                <TableHead className="text-end">Durée</TableHead>
                <TableHead className="text-end">Élèves</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {given.lessons.map((lesson) => (
                <TableRow key={lesson.id}>
                  <TableCell className="tabular-nums">{formatShortDay(lesson.date)}</TableCell>
                  <TableCell>{lesson.subjectName}</TableCell>
                  <TableCell>{lesson.topic ?? "—"}</TableCell>
                  <TableCell className="text-end tabular-nums">
                    {formatMinutes(lesson.minutes)}
                  </TableCell>
                  <TableCell className="text-end tabular-nums">{lesson.studentCount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex flex-col gap-2">
            <p>Fait le {formatDay(today)}.</p>
            <p className="text-muted-foreground">Signature et cachet de l’établissement</p>
            <div className="h-24 max-w-sm rounded-xl border" />
          </div>
        </>
      )}
    </Page>
  );
}
