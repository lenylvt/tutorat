import { Link } from "@tanstack/react-router";
import { ArrowLeftIcon, CalendarIcon, UsersRoundIcon } from "lucide-react";

import { Button } from "@/web/lib/ui/button";

import { ConversationIcon } from "../conversation-icon";
import type { Conversation } from "../message-queries";

/** Back to the list, who is in the conversation, and the lesson or group it belongs to. */
export function ConversationHeader({ conversation }: { conversation: Conversation }) {
  const people = conversation.members.map((member) => member.name).join(", ");

  return (
    <header className="flex items-center gap-2 border-b px-2 py-2 lg:px-6">
      <Button
        aria-label="Retour aux messages"
        className="rounded-full"
        render={<Link to="/messages" />}
        size="icon"
        variant="ghost"
      >
        <ArrowLeftIcon aria-hidden="true" />
      </Button>
      <ConversationIcon className="size-9" type={conversation.type ?? "direct"} />
      <div className="flex min-w-0 flex-1 flex-col">
        <h1 className="truncate font-semibold">{conversation.title}</h1>
        <p className="truncate text-muted-foreground text-xs" title={people}>
          {people}
        </p>
      </div>
      {conversation.lessonId && (
        <Button
          aria-label="Voir la séance"
          className="rounded-full"
          render={<Link params={{ lessonId: conversation.lessonId }} to="/seances/$lessonId" />}
          size="icon"
          variant="ghost"
        >
          <CalendarIcon aria-hidden="true" />
        </Button>
      )}
      {conversation.groupId && (
        <Button
          aria-label="Voir le groupe"
          className="rounded-full"
          render={<Link params={{ groupId: conversation.groupId }} to="/groupes/$groupId" />}
          size="icon"
          variant="ghost"
        >
          <UsersRoundIcon aria-hidden="true" />
        </Button>
      )}
    </header>
  );
}
