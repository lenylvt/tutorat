import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";

import { ConversationIcon } from "./conversation-icon";
import { chatRequestsQuery, conversationsQuery } from "./message-queries";

/** People who would like to chat: accept opens the conversation, decline closes the request. */
export function ChatRequestsSection() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const requests = useQuery(chatRequestsQuery);

  const respond = useMutation({
    mutationFn: async ({ id, isAccepted }: { id: string; isAccepted: boolean }) =>
      call(api.api["chat-requests"][":id"].respond.$post({ param: { id }, json: { isAccepted } })),
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries(chatRequestsQuery);

      const previous = queryClient.getQueryData(chatRequestsQuery.queryKey);

      queryClient.setQueryData(chatRequestsQuery.queryKey, (current) =>
        current?.filter((request) => request.id !== id),
      );

      return { previous };
    },
    onSuccess: ({ conversationId }) => {
      if (conversationId) {
        void navigate({ to: "/messages/$conversationId", params: { conversationId } });
      }
    },
    onError: (error, input, context) => {
      queryClient.setQueryData(chatRequestsQuery.queryKey, context?.previous);

      toastError(error, () => respond.mutate(input));
    },
    onSettled: async () => {
      await queryClient.invalidateQueries(chatRequestsQuery);

      await queryClient.invalidateQueries({ queryKey: conversationsQuery.queryKey, exact: true });
    },
  });

  if (!requests.data || requests.data.length === 0) {
    return null;
  }

  return (
    <section aria-label="Demandes de discussion" className="flex flex-col gap-2">
      {requests.data.map((request) => (
        <div
          className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card px-4 py-3"
          key={request.id}
        >
          <ConversationIcon type="direct" />
          <div className="flex min-w-0 flex-1 basis-48 flex-col gap-0.5">
            <p>
              <span className="font-medium">{request.fromName}</span> aimerait discuter avec vous
            </p>
            {request.message && (
              <p className="truncate text-muted-foreground text-sm">« {request.message} »</p>
            )}
          </div>
          <div className="flex gap-2 max-sm:w-full max-sm:*:flex-1">
            <Button onClick={() => respond.mutate({ id: request.id, isAccepted: true })} size="sm">
              Accepter
            </Button>
            <Button
              onClick={() => respond.mutate({ id: request.id, isAccepted: false })}
              size="sm"
              variant="ghost"
            >
              Refuser
            </Button>
          </div>
        </div>
      ))}
    </section>
  );
}
