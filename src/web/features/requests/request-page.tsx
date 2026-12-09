import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon, MessageCircleIcon, SearchXIcon } from "@/web/lib/icons";
import { useState } from "react";

import { dayOfWeek } from "@/shared/calendar/iso-date";
import { formatPeriod } from "@/shared/calendar/format-period";
import { FileRow } from "@/web/features/files";
import { CancelDialog } from "@/web/features/lessons";
import { useSchool } from "@/web/features/session";
import { formatDateTime, formatShortDay } from "@/web/lib/format";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { ActionRow } from "@/web/lib/screen/action-row";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";
import { Spinner } from "@/web/lib/ui/spinner";

import { myRequestsQuery, openSlotsQuery } from "./request-queries";
import type { MyRequest } from "./request-queries";
import { isExpired, requestStatus } from "./request-status";
import { parseSlotKeys, slotKey } from "@/web/lib/controls/slot-keys";
import { TutorSlotPicker } from "./tutor-slot-picker";

function AddSlots({ request }: { request: MyRequest }) {
  const queryClient = useQueryClient();
  const slots = useQuery(openSlotsQuery(request.chapterId));
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const taken = new Set(request.slots.map(slotKey));

  const add = useMutation({
    mutationFn: async () =>
      call(
        api.api.requests[":id"].slots.$post({
          param: { id: request.id },
          json: { slots: parseSlotKeys(selected) },
        }),
      ),
    onSuccess: ({ added }) => {
      setSelected(new Set());

      toastSuccess(added > 0 ? "Créneaux ajoutés" : "Ces créneaux ne sont plus possibles");
    },
    onError: (error) => toastError(error, () => add.mutate()),
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["requests"] }),
  });

  const free = slots.data?.filter((slot) => !taken.has(slotKey(slot))) ?? [];

  return (
    <Section
      hint="Plus vous en proposez, plus vite un tuteur pourra accepter."
      title="Ajouter des créneaux"
    >
      {slots.isPending && <LoadingRows count={3} />}
      {slots.isError && <ErrorState error={slots.error} onRetry={() => void slots.refetch()} />}
      {slots.data && free.length === 0 && (
        <p className="text-muted-foreground">Aucun autre créneau libre pour l’instant.</p>
      )}
      {free.length > 0 && (
        <div className="flex flex-col gap-4">
          <TutorSlotPicker onChange={setSelected} selected={selected} slots={free} />
          <Button disabled={selected.size === 0 || add.isPending} onClick={() => add.mutate()}>
            {add.isPending && <Spinner aria-hidden="true" />}
            {selected.size === 0
              ? "Cochez des créneaux"
              : `Ajouter ${selected.size} créneau${selected.size > 1 ? "x" : ""}`}
          </Button>
        </div>
      )}
    </Section>
  );
}

// What happens next, in one line under the title.
function nextStep(request: MyRequest) {
  if (isExpired(request)) {
    return "Tous ses créneaux sont passés. Ajoutez-en de nouveaux pour la relancer.";
  }

  if (request.status === "cancelled") {
    return "Les tuteurs ne la voient plus.";
  }

  if (request.kind === "chat") {
    return request.status === "accepted"
      ? "Un tuteur a pris votre question : la conversation continue dans Messages."
      : "Les tuteurs du chapitre la voient. Le premier qui répond ouvre un chat avec vous.";
  }

  return request.status === "accepted"
    ? "Un tuteur a accepté : la séance est prévue."
    : "Les tuteurs libres sur vos créneaux la voient. Vous serez prévenu dès qu’un tuteur accepte.";
}

function RequestDetail({ request }: { request: MyRequest }) {
  const school = useSchool();
  const queryClient = useQueryClient();
  const status = requestStatus(request);
  // The page's time of opening is enough to tell whether the exclusivity still runs.
  const [openedAt] = useState(() => Date.now());

  const cancel = useMutation({
    mutationFn: async (note: string) =>
      call(api.api.requests[":id"].cancel.$post({ param: { id: request.id }, json: { note } })),
    onMutate: async () => {
      await queryClient.cancelQueries(myRequestsQuery);

      const previous = queryClient.getQueryData(myRequestsQuery.queryKey);

      queryClient.setQueryData(myRequestsQuery.queryKey, (current) =>
        current?.map((candidate) =>
          candidate.id === request.id ? { ...candidate, status: "cancelled" as const } : candidate,
        ),
      );

      return { previous };
    },
    onError: (error, note, context) => {
      queryClient.setQueryData(myRequestsQuery.queryKey, context?.previous);

      toastError(error, () => cancel.mutate(note));
    },
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["requests"] }),
  });

  const isChat = request.kind === "chat";
  const isOpen = request.status === "open";

  return (
    <>
      <Section
        action={
          <Badge size="lg" variant={status.variant}>
            {status.label}
          </Badge>
        }
        description={nextStep(request)}
        title={isChat ? "Question par chat" : "Demande de séance"}
      >
        <div className="flex flex-col gap-5">
          {isChat && request.message && (
            <blockquote className="whitespace-pre-wrap rounded-xl bg-muted px-4 py-3">
              {request.message}
            </blockquote>
          )}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3">
            {request.targetTutorName && (
              <>
                <dt className="text-muted-foreground">Tuteur demandé</dt>
                <dd>
                  {request.targetTutorName}
                  {isOpen &&
                    request.exclusiveUntil &&
                    new Date(request.exclusiveUntil).getTime() > openedAt && (
                      <span className="block text-muted-foreground text-sm">
                        Réservée jusqu’au {formatDateTime(request.exclusiveUntil)}, puis ouverte à
                        tous les tuteurs.
                      </span>
                    )}
                </dd>
              </>
            )}
            {!isChat && request.message && (
              <>
                <dt className="text-muted-foreground">Message</dt>
                <dd className="whitespace-pre-wrap">{request.message}</dd>
              </>
            )}
            {request.files.length > 0 && (
              <>
                <dt className="text-muted-foreground">Fichiers</dt>
                <dd className="flex min-w-0 flex-col divide-y">
                  {request.files.map((file) => (
                    <FileRow file={file} key={file.id} />
                  ))}
                </dd>
              </>
            )}
            {!isChat && (
              <>
                <dt className="text-muted-foreground">Créneaux</dt>
                <dd>
                  <ul className="flex flex-col gap-1 tabular-nums">
                    {request.slots.map((slot) => (
                      <li className="first-letter:uppercase" key={slotKey(slot)}>
                        {formatShortDay(slot.date)},{" "}
                        {formatPeriod(school.periods, slot.periodNumber, dayOfWeek(slot.date))}
                      </li>
                    ))}
                  </ul>
                </dd>
              </>
            )}
            <dt className="text-muted-foreground">Envoyée</dt>
            <dd>{formatDateTime(request.createdAt)}</dd>
          </dl>
          <ActionRow
            danger={
              isOpen && (
                <CancelDialog
                  confirmLabel={isChat ? "Annuler la question" : "Annuler la demande"}
                  description="Les tuteurs ne la verront plus."
                  onConfirm={(note) => cancel.mutate(note)}
                  title={isChat ? "Annuler la question ?" : "Annuler la demande ?"}
                  triggerLabel={isChat ? "Annuler la question" : "Annuler la demande"}
                />
              )
            }
          >
            {request.lessonId && (
              <Button
                render={<Link params={{ lessonId: request.lessonId }} to="/seances/$lessonId" />}
              >
                Voir la séance
                <ArrowRightIcon aria-hidden="true" />
              </Button>
            )}
            {request.conversationId && (
              <Button
                variant={request.lessonId ? "outline" : "default"}
                render={
                  <Link
                    params={{ conversationId: request.conversationId }}
                    to="/messages/$conversationId"
                  />
                }
              >
                <MessageCircleIcon aria-hidden="true" />
                Ouvrir le chat
              </Button>
            )}
            {isOpen && isChat && (
              <Button render={<Link to="/aide" />} variant="outline">
                Demander plutôt une séance
              </Button>
            )}
          </ActionRow>
        </div>
      </Section>
      {isOpen && !isChat && <AddSlots request={request} />}
    </>
  );
}

export function RequestPage({ requestId }: { requestId: string }) {
  const requests = useQuery(myRequestsQuery);
  const request = requests.data?.find((candidate) => candidate.id === requestId);

  return (
    <Page title={request ? `${request.subjectName} · ${request.chapterTitle}` : "Demande"}>
      {requests.isPending && <LoadingRows count={4} />}
      {requests.isError && (
        <ErrorState error={requests.error} onRetry={() => void requests.refetch()} />
      )}
      {requests.data && !request && (
        <EmptyState
          description="Elle a peut-être été archivée."
          icon={SearchXIcon}
          title="Demande introuvable"
        />
      )}
      {request && <RequestDetail request={request} />}
    </Page>
  );
}
