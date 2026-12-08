import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError } from "@/web/lib/toast-error";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

import { agendaFeedQuery } from "./agenda-feed-query";

/** The address comes from the server: no guess to show, the button shows progress instead. */
export function useCreateAgendaFeed() {
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: async () => call(api.api.agenda.feed.$post()),
    onSuccess: (feed) => queryClient.setQueryData(agendaFeedQuery.queryKey, feed),
    onError: (error) => toastError(error, () => create.mutate()),
  });

  return create;
}

export function useRemoveAgendaFeed() {
  return useOptimisticMutation({
    queryKey: agendaFeedQuery.queryKey,
    mutationFn: async () => call(api.api.agenda.feed.$delete()),
    apply: () => ({ url: null }),
    invalidate: [agendaFeedQuery.queryKey],
  });
}
