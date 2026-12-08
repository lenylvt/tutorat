import { Link } from "@tanstack/react-router";
import { MoreHorizontalIcon } from "@/web/lib/icons";

import type { Reaction } from "@/shared/reactions";
import { FileAttachment } from "@/web/features/files";
import { cn } from "@/web/lib/cn";
import { Button } from "@/web/lib/ui/button";
import { ContextMenu, ContextMenuPopup, ContextMenuTrigger } from "@/web/lib/ui/context-menu";
import { Menu, MenuPopup, MenuTrigger } from "@/web/lib/ui/menu";

import type { ChatMessage } from "../../message-queries";
import { MessageActions } from "./message-actions";
import { ReactionBar } from "./reaction-bar";
import { splitLinks } from "./split-links";

const LINK_CLASS = "font-medium underline underline-offset-4";

function MessageLink({ message }: { message: ChatMessage }) {
  if (message.linkId === null) {
    return null;
  }

  if (message.linkType === "lesson") {
    return (
      <Link className={LINK_CLASS} params={{ lessonId: message.linkId }} to="/seances/$lessonId">
        Voir la séance
      </Link>
    );
  }

  return message.linkType === "file" ? (
    <a
      className={LINK_CLASS}
      href={`/api/files/${message.linkId}/content`}
      rel="noreferrer"
      target="_blank"
    >
      Ouvrir le fichier
    </a>
  ) : null;
}

function MessageContent({ message }: { message: ChatMessage }) {
  if (message.deletedAt) {
    return <span className="italic opacity-72">Message supprimé</span>;
  }

  return (
    <>
      {message.body !== "" && (
        <p className="whitespace-pre-wrap break-words">
          {splitLinks(message.body).map((part, index) =>
            part.kind === "link" ? (
              <a
                className={LINK_CLASS}
                href={part.href}
                key={index}
                rel="noreferrer"
                target="_blank"
              >
                {part.value}
              </a>
            ) : (
              part.value
            ),
          )}
        </p>
      )}
      <MessageLink message={message} />
      {message.files.map((file) => (
        <FileAttachment file={file} key={file.id} />
      ))}
    </>
  );
}

type MessageBubbleProps = {
  message: ChatMessage;
  isMine: boolean;
  /** Given for someone else's message, when the reader may write here. */
  onReact?: (reaction: Reaction, isOn: boolean) => void;
  onDelete?: () => void;
};

/**
 * One message: text, its link and files, then its reactions. Its actions (react, copy, delete)
 * open from the hover button, a right click or a long press.
 */
export function MessageBubble({ message, isMine, onReact, onDelete }: MessageBubbleProps) {
  const isPending = message.id.startsWith("pending-");

  const hasActions =
    !message.deletedAt &&
    !isPending &&
    (message.body !== "" || onReact !== undefined || onDelete !== undefined);

  const bubbleClass = cn(
    "flex max-w-[min(80%,36rem)] min-w-0 flex-col gap-1.5 rounded-2xl px-3.5 py-2",
    isMine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
    isPending && "opacity-64",
  );

  const actions = <MessageActions message={message} onDelete={onDelete} onReact={onReact} />;

  return (
    <div className="flex flex-col gap-1">
      <div
        className={cn("group flex items-center gap-1", isMine ? "flex-row-reverse" : "flex-row")}
      >
        {hasActions ? (
          <ContextMenu>
            {/* A long press opens the actions on a phone, so it must not select the text. */}
            <ContextMenuTrigger className={cn(bubbleClass, "pointer-coarse:select-none")}>
              <MessageContent message={message} />
            </ContextMenuTrigger>
            <ContextMenuPopup>{actions}</ContextMenuPopup>
          </ContextMenu>
        ) : (
          <div className={bubbleClass}>
            <MessageContent message={message} />
          </div>
        )}
        {hasActions && (
          <Menu>
            <MenuTrigger
              render={
                <Button
                  aria-label="Actions sur le message"
                  className={cn(
                    "opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 data-popup-open:opacity-100",
                    // Phones use the long press; the team keeps the button it deletes from.
                    onDelete ? "pointer-coarse:opacity-100" : "pointer-coarse:hidden",
                  )}
                  size="icon-xs"
                  variant="ghost"
                />
              }
            >
              <MoreHorizontalIcon aria-hidden="true" />
            </MenuTrigger>
            <MenuPopup align={isMine ? "end" : "start"}>{actions}</MenuPopup>
          </Menu>
        )}
      </div>
      {!message.deletedAt && (
        <ReactionBar isMine={isMine} onReact={onReact} reactions={message.reactions} />
      )}
    </div>
  );
}
