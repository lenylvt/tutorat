import { Link } from "@tanstack/react-router";
import { MoreHorizontalIcon } from "@/web/lib/icons";

import type { Reaction } from "@/shared/reactions";
import { FileAttachment } from "@/web/features/files";
import { cn } from "@/web/lib/cn";
import { Button } from "@/web/lib/ui/button";
import { ContextMenu, ContextMenuPopup, ContextMenuTrigger } from "@/web/lib/ui/context-menu";
import { Menu, MenuPopup, MenuTrigger } from "@/web/lib/ui/menu";

import type { ChatMessage } from "../../message-queries";
import { HighlightedText } from "../search/highlighted-text";
import { MessageActions } from "./message-actions";
import { QuotedMessage } from "./quoted-message";
import { ReactionBar } from "./reaction-bar";
import { splitLinks } from "./split-links";
import { SwipeToReply } from "./swipe-to-reply";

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

// The result the find bar is on: brought to the middle of the screen as it becomes current.
function scrollIntoCenter(node: HTMLDivElement | null) {
  node?.scrollIntoView({ block: "center" });
}

function MessageContent({ message, highlight }: { message: ChatMessage; highlight: string }) {
  if (message.deletedAt) {
    return <span className="italic opacity-72">Message supprimé</span>;
  }

  return (
    <>
      {message.replyTo && <QuotedMessage quote={message.replyTo} />}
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
                <HighlightedText query={highlight} text={part.value} />
              </a>
            ) : (
              <HighlightedText key={index} query={highlight} text={part.value} />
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
  /** Absent when the reader may not write here. */
  onReply?: () => void;
  /** Given for someone else's message, when the reader may write here. */
  onReact?: (reaction: Reaction, isOn: boolean) => void;
  onDelete?: () => void;
  /** The words the find bar looks for, and whether this message is the result it is on. */
  search?: { query: string; isCurrent: boolean };
};

/**
 * One message: what it answers, text, its link and files, then its reactions. Its actions (react,
 * reply, copy, delete) open from the hover button, a right click or a long press; swiping it to the
 * right replies.
 */
export function MessageBubble({
  message,
  isMine,
  onReply,
  onReact,
  onDelete,
  search,
}: MessageBubbleProps) {
  const isPending = message.id.startsWith("pending-");

  const hasActions =
    !message.deletedAt &&
    !isPending &&
    (message.body !== "" ||
      onReply !== undefined ||
      onReact !== undefined ||
      onDelete !== undefined);

  const reply = message.deletedAt || isPending ? undefined : onReply;

  const bubbleClass = cn(
    "flex max-w-[min(80%,36rem)] min-w-0 flex-col gap-1.5 rounded-2xl px-3.5 py-2",
    isMine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
    isPending && "opacity-64",
    search?.isCurrent && "outline-2 outline-warning outline-offset-2",
  );

  const actions = (
    <MessageActions message={message} onDelete={onDelete} onReact={onReact} onReply={reply} />
  );

  return (
    <div
      className="flex flex-col gap-1"
      id={`message-${message.id}`}
      ref={search?.isCurrent ? scrollIntoCenter : undefined}
    >
      <SwipeToReply onReply={reply}>
        <div
          className={cn("group flex items-center gap-1", isMine ? "flex-row-reverse" : "flex-row")}
        >
          {hasActions ? (
            <ContextMenu>
              {/* A long press opens the actions on a phone, so it must not select the text. */}
              <ContextMenuTrigger className={cn(bubbleClass, "pointer-coarse:select-none")}>
                <MessageContent highlight={search?.query ?? ""} message={message} />
              </ContextMenuTrigger>
              <ContextMenuPopup>{actions}</ContextMenuPopup>
            </ContextMenu>
          ) : (
            <div className={bubbleClass}>
              <MessageContent highlight={search?.query ?? ""} message={message} />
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
      </SwipeToReply>
      {!message.deletedAt && (
        <ReactionBar isMine={isMine} onReact={onReact} reactions={message.reactions} />
      )}
    </div>
  );
}
