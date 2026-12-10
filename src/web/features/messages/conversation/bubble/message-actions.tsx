import { CopyIcon, MessageCircleIcon, Trash2Icon } from "@/web/lib/icons";

import { MESSAGE_REACTIONS } from "@/shared/db/column-values";
import { REACTION_LOOKS } from "@/shared/reactions";
import type { Reaction } from "@/shared/reactions";
import { cn } from "@/web/lib/cn";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { MenuGroup, MenuItem, MenuSeparator } from "@/web/lib/ui/menu";

import type { ChatMessage } from "../../message-queries";

type MessageActionsProps = {
  message: ChatMessage;
  onReply?: () => void;
  onReact?: (reaction: Reaction, isOn: boolean) => void;
  onDelete?: () => void;
};

async function copyBody(body: string) {
  try {
    await navigator.clipboard.writeText(body);

    toastSuccess("Message copié");
  } catch (error) {
    toastError(error);
  }
}

/**
 * What can be done to one message, the same in the hover menu and the long-press one: react,
 * reply, copy its text, and for the team delete it. Context menu items are Base UI's menu items.
 */
export function MessageActions({ message, onReply, onReact, onDelete }: MessageActionsProps) {
  const given = new Set(
    message.reactions.filter((reaction) => reaction.isMine).map((reaction) => reaction.reaction),
  );

  return (
    <>
      {onReact && (
        <>
          <MenuGroup aria-label="Réagir" className="flex gap-0.5">
            {MESSAGE_REACTIONS.map((reaction) => {
              const isGiven = given.has(reaction);
              const { emoji, label } = REACTION_LOOKS[reaction];

              return (
                <MenuItem
                  aria-label={isGiven ? `Retirer « ${label} »` : label}
                  className={cn("justify-center px-2 text-lg", isGiven && "bg-input/64")}
                  key={reaction}
                  onClick={() => onReact(reaction, !isGiven)}
                  title={label}
                >
                  {emoji}
                </MenuItem>
              );
            })}
          </MenuGroup>
          {(onReply || message.body !== "" || onDelete) && <MenuSeparator />}
        </>
      )}
      {onReply && (
        <MenuItem onClick={onReply}>
          <MessageCircleIcon aria-hidden="true" />
          Répondre
        </MenuItem>
      )}
      {message.body !== "" && (
        <MenuItem onClick={() => void copyBody(message.body)}>
          <CopyIcon aria-hidden="true" />
          Copier le message
        </MenuItem>
      )}
      {onDelete && (
        <MenuItem onClick={onDelete} variant="destructive">
          <Trash2Icon aria-hidden="true" />
          Supprimer le message
        </MenuItem>
      )}
    </>
  );
}
