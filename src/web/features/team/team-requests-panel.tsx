import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ActForPickerDialog } from "@/web/features/act-for";
import { CancelDialog } from "@/web/features/lessons";
import { TeamRequestActions } from "@/web/features/team-booking";
import { ChapterLink, PersonLink } from "@/web/features/links";
import { formatAgo, formatCountOf } from "@/web/lib/format";
import { matchesText } from "@/web/lib/matches-text";
import { Panel } from "@/web/lib/screen/panel";
import { SearchInput } from "@/web/lib/controls/search-input";
import { Section } from "@/web/lib/screen/section";
import { Toolbar } from "@/web/lib/screen/toolbar";
import { Segmented } from "@/web/lib/controls/segmented";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { VirtualRows } from "@/web/lib/screen/virtual-rows";

import { teamRequestsQuery } from "./team-queries";
import { useCancelTeamRequest } from "./use-cancel-team-request";

type Status = "open" | "accepted" | "cancelled";

const STATUSES = [
  { value: "all", label: "Toutes" },
  { value: "open", label: "En attente" },
  { value: "accepted", label: "Acceptées" },
  { value: "cancelled", label: "Annulées" },
] as const;

const STATUS_BADGES = {
  open: { label: "En attente", variant: "info" },
  accepted: { label: "Acceptée", variant: "success" },
  cancelled: { label: "Annulée", variant: "secondary" },
} as const;

type TeamRequestsPanelProps = {
  status: Status | undefined;
  onStatusChange: (status: Status | undefined) => void;
};

export function TeamRequestsPanel({ status, onStatusChange }: TeamRequestsPanelProps) {
  const requests = useQuery(teamRequestsQuery(status));
  const cancel = useCancelTeamRequest(status);
  const [text, setText] = useState("");

  const shown =
    requests.data?.filter((request) =>
      matchesText(
        text,
        request.studentName,
        request.chapterTitle,
        request.subjectName,
        request.classCode,
      ),
    ) ?? [];

  return (
    <Panel>
      <Toolbar
        actions={
          <ActForPickerDialog
            description="Choisissez l’élève : sa page de demande s’ouvre, et vous la remplissez pour lui."
            label="Nouvelle demande"
            path="/aide"
            role="student"
          />
        }
      >
        <SearchInput label="Élève, classe, chapitre" onChange={setText} value={text} />
        <Segmented
          className="grow"
          label="Statut"
          onChange={(next) => onStatusChange(next === "all" ? undefined : next)}
          options={STATUSES}
          value={status ?? "all"}
        />
      </Toolbar>
      {requests.isPending && <LoadingRows count={6} />}
      {requests.isError && (
        <ErrorState error={requests.error} onRetry={() => void requests.refetch()} />
      )}
      {requests.data && (
        <Section isFlush title={formatCountOf(shown.length, "demande")}>
          {shown.length === 0 && (
            <p className="px-4 py-3 text-muted-foreground">Aucune demande ne correspond.</p>
          )}
          <VirtualRows
            className="divide-y"
            renderRow={(request) => (
              // On a phone the actions go under the text instead of squeezing it.
              <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-start">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span>
                    <PersonLink id={request.studentId} name={request.studentName} />
                    {request.classCode && (
                      <span className="text-muted-foreground"> ({request.classCode})</span>
                    )}
                  </span>
                  <span className="text-muted-foreground text-sm">
                    {request.subjectName} ·{" "}
                    <ChapterLink id={request.chapterId} title={request.chapterTitle} /> ·{" "}
                    {request.kind === "chat"
                      ? "question par chat"
                      : `${request.slotCount ?? 0} créneau${(request.slotCount ?? 0) > 1 ? "x" : ""}`}{" "}
                    · {formatAgo(request.createdAt)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:flex-col sm:items-end">
                  <Badge variant={STATUS_BADGES[request.status].variant}>
                    {STATUS_BADGES[request.status].label}
                  </Badge>
                  <div className="flex items-center gap-1">
                    <TeamRequestActions request={request} />
                  </div>
                  {request.status === "open" && (
                    <CancelDialog
                      confirmLabel="Annuler la demande"
                      description={`${request.studentName} est prévenu, avec votre mot s’il y en a un.`}
                      onConfirm={(note) => cancel.mutate({ id: request.id, note })}
                      title="Annuler cette demande ?"
                      triggerLabel="Annuler"
                      triggerSize="sm"
                    />
                  )}
                </div>
              </div>
            )}
            rowKey={(request) => request.id}
            rows={shown}
          />
        </Section>
      )}
    </Panel>
  );
}
