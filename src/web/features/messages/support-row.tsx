import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError } from "@/web/lib/toast-error";
import { Spinner } from "@/web/lib/ui/spinner";

import { ConversationIcon } from "./conversation-icon";

/** Shown until the person has a conversation with the team: one tap opens it. */
export function SupportRow() {
  const navigate = useNavigate();

  const open = useMutation({
    mutationFn: async () => call(api.api.conversations.support.$post()),
    onSuccess: ({ conversationId }) =>
      void navigate({ to: "/messages/$conversationId", params: { conversationId } }),
    onError: (error) => toastError(error, () => open.mutate()),
  });

  return (
    <button
      className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left outline-none hover:bg-accent/50 focus-visible:bg-accent/50"
      disabled={open.isPending}
      onClick={() => open.mutate()}
      type="button"
    >
      <ConversationIcon type="support" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium">L’équipe du tutorat</span>
        <span className="truncate text-muted-foreground text-sm">
          Une question, un souci ? Écrivez-nous.
        </span>
      </span>
      {open.isPending && <Spinner aria-hidden="true" />}
    </button>
  );
}
