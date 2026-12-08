import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { z } from "zod";

import type { acceptRequestsSchema } from "@/shared/requests";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError, toastSuccess, toastUndo } from "@/web/lib/toast-error";

import { inboxQuery, withoutRequests } from "./inbox-query";

type Acceptance = z.infer<typeof acceptRequestsSchema>;

/** Accepting makes the cards go at once; the lesson opens when the server confirms it. */
export function useAcceptRequests() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const accept = useMutation({
    mutationFn: async (acceptance: Acceptance) =>
      call(api.api.requests.accept.$post({ json: acceptance })),
    onMutate: async (acceptance) => {
      await queryClient.cancelQueries(inboxQuery);

      const previous = queryClient.getQueryData(inboxQuery.queryKey);

      queryClient.setQueryData(inboxQuery.queryKey, (inbox) =>
        withoutRequests(inbox, new Set(acceptance.requestIds)),
      );

      return { previous };
    },
    onSuccess: ({ lessonId }) => {
      toastSuccess("Séance prévue", "Les élèves sont prévenus.");

      void navigate({ to: "/seances/$lessonId", params: { lessonId } });
    },
    onError: (error, acceptance, context) => {
      queryClient.setQueryData(inboxQuery.queryKey, context?.previous);

      toastError(error, () => accept.mutate(acceptance));
    },
    onSettled: async () =>
      queryClient
        .invalidateQueries({ queryKey: ["requests"] })
        .then(async () => queryClient.invalidateQueries({ queryKey: ["lessons"] })),
  });

  return accept;
}

/** Gives a "Pas pour moi" back: the request returns to the inbox. */
function useUndoDecline() {
  const queryClient = useQueryClient();

  const undo = useMutation({
    mutationFn: async (requestId: string) =>
      call(api.api.requests[":id"].decline.$delete({ param: { id: requestId } })),
    onError: (error, requestId) => toastError(error, () => undo.mutate(requestId)),
    onSettled: async () => queryClient.invalidateQueries(inboxQuery),
  });

  return undo;
}

export function useDeclineRequest() {
  const queryClient = useQueryClient();
  const undo = useUndoDecline();

  const decline = useMutation({
    mutationFn: async (requestId: string) =>
      call(api.api.requests[":id"].decline.$post({ param: { id: requestId } })),
    onMutate: async (requestId) => {
      await queryClient.cancelQueries(inboxQuery);

      const previous = queryClient.getQueryData(inboxQuery.queryKey);

      queryClient.setQueryData(inboxQuery.queryKey, (inbox) =>
        withoutRequests(inbox, new Set([requestId])),
      );

      return { previous };
    },
    onSuccess: (_result, requestId, context) => {
      toastUndo("Retirée de vos demandes", () => {
        queryClient.setQueryData(inboxQuery.queryKey, context.previous);

        undo.mutate(requestId);
      });
    },
    onError: (error, requestId, context) => {
      queryClient.setQueryData(inboxQuery.queryKey, context?.previous);

      toastError(error, () => decline.mutate(requestId));
    },
    onSettled: async () => queryClient.invalidateQueries(inboxQuery),
  });

  return decline;
}

/** Taking a question: it leaves the inbox at once, and the chat opens once the server has it. */
export function useAnswerQuestion() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const answer = useMutation({
    mutationFn: async (requestId: string) =>
      call(api.api.requests[":id"].answer.$post({ param: { id: requestId } })),
    onMutate: async (requestId) => {
      await queryClient.cancelQueries(inboxQuery);

      const previous = queryClient.getQueryData(inboxQuery.queryKey);

      queryClient.setQueryData(inboxQuery.queryKey, (inbox) =>
        withoutRequests(inbox, new Set([requestId])),
      );

      return { previous };
    },
    onSuccess: ({ conversationId }) => {
      void navigate({ to: "/messages/$conversationId", params: { conversationId } });
    },
    onError: (error, requestId, context) => {
      queryClient.setQueryData(inboxQuery.queryKey, context?.previous);

      toastError(error, () => answer.mutate(requestId));
    },
    onSettled: async () =>
      queryClient
        .invalidateQueries({ queryKey: ["requests"] })
        .then(async () => queryClient.invalidateQueries({ queryKey: ["conversations"] })),
  });

  return answer;
}
