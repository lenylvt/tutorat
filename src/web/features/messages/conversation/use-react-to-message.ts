import { MESSAGE_REACTIONS } from "@/shared/db/column-values";
import type { Reaction } from "@/shared/reactions";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

import { conversationQuery } from "../message-queries";
import type { ChatMessage } from "../message-queries";

type ReactionChange = { messageId: string; reaction: Reaction; isOn: boolean };

function withReaction(message: ChatMessage, { reaction, isOn }: ReactionChange) {
  const current = message.reactions.find((given) => given.reaction === reaction);

  if (isOn === (current?.isMine ?? false)) {
    return message;
  }

  const count = (current?.count ?? 0) + (isOn ? 1 : -1);

  const others = message.reactions.filter((given) => given.reaction !== reaction);

  return {
    ...message,
    reactions: (count === 0 ? others : [...others, { reaction, count, isMine: isOn }]).toSorted(
      (a, b) => MESSAGE_REACTIONS.indexOf(a.reaction) - MESSAGE_REACTIONS.indexOf(b.reaction),
    ),
  };
}

/** Gives or takes back a reaction: the count changes at the tap, and goes back if refused. */
export function useReactToMessage(conversationId: string) {
  const query = conversationQuery(conversationId);

  return useOptimisticMutation({
    queryKey: query.queryKey,
    mutationFn: async ({ messageId, reaction, isOn }: ReactionChange) => {
      const param = { id: conversationId, messageId, reaction };
      const route = api.api.conversations[":id"].messages[":messageId"].reactions[":reaction"];

      return call(isOn ? route.$put({ param }) : route.$delete({ param }));
    },
    apply: (current, change) => ({
      ...current,
      messages: current.messages.map((message) =>
        message.id === change.messageId ? withReaction(message, change) : message,
      ),
    }),
    invalidate: [query.queryKey],
  });
}
