import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { PersonLink } from "@/web/features/links";
import { useViewer } from "@/web/features/session";
import { formatCountOf } from "@/web/lib/format";
import {
  CalendarIcon,
  ChevronDownIcon,
  LogOutIcon,
  Trash2Icon,
  UsersRoundIcon,
} from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@/web/lib/ui/dialog";

import { ConversationIcon } from "../../conversation-icon";
import type { Conversation } from "../../message-queries";

type ConversationDetailsDialogProps = {
  conversation: Conversation;
  onLeave?: () => void;
  onDelete?: () => void;
};

/** The title bar, and behind it who is in the conversation, what it belongs to, leaving or deleting. */
export function ConversationDetailsDialog({
  conversation,
  onLeave,
  onDelete,
}: ConversationDetailsDialogProps) {
  const viewer = useViewer();
  const [isOpen, setOpen] = useState(false);
  const people = conversation.members.map((member) => member.name).join(", ");
  const { lessonId, groupId } = conversation;

  return (
    <Dialog onOpenChange={setOpen} open={isOpen}>
      <h1 className="min-w-0 flex-1">
        <DialogTrigger className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg px-1 py-0.5 text-start outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring">
          <ConversationIcon className="size-9" type={conversation.type ?? "direct"} />
          <span className="flex min-w-0 flex-col">
            <span className="flex items-center gap-1">
              <span className="truncate font-semibold">{conversation.title}</span>
              <ChevronDownIcon aria-hidden="true" className="size-3.5 shrink-0 opacity-64" />
            </span>
            <span className="truncate font-normal text-muted-foreground text-xs" title={people}>
              {people}
            </span>
          </span>
        </DialogTrigger>
      </h1>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{conversation.title}</DialogTitle>
          <DialogDescription>
            {formatCountOf(conversation.members.length, "participant")}. L’équipe du tutorat peut
            lire cette conversation.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex flex-col gap-4">
          <ul aria-label="Participants" className="flex flex-col divide-y rounded-xl border">
            {conversation.members.map((member) => (
              <li className="flex min-h-11 items-center justify-between gap-2 px-3" key={member.id}>
                <PersonLink id={member.id} name={member.name} />
                {member.id === viewer.id && (
                  <span className="text-muted-foreground text-sm">Vous</span>
                )}
              </li>
            ))}
          </ul>
          {lessonId && (
            <Button
              render={<Link params={{ lessonId }} to="/seances/$lessonId" />}
              variant="outline"
            >
              <CalendarIcon aria-hidden="true" />
              Voir la séance
            </Button>
          )}
          {groupId && (
            <Button render={<Link params={{ groupId }} to="/groupes/$groupId" />} variant="outline">
              <UsersRoundIcon aria-hidden="true" />
              Voir le groupe
            </Button>
          )}
        </DialogPanel>
        {(onLeave || onDelete) && (
          <DialogFooter>
            {onLeave && (
              <Button
                onClick={() => {
                  setOpen(false);

                  onLeave();
                }}
                variant="outline"
              >
                <LogOutIcon aria-hidden="true" />
                Quitter la conversation
              </Button>
            )}
            {onDelete && (
              <Button
                onClick={() => {
                  setOpen(false);

                  onDelete();
                }}
                variant="destructive-outline"
              >
                <Trash2Icon aria-hidden="true" />
                Supprimer pour tout le monde
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogPopup>
    </Dialog>
  );
}
