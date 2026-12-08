import { Link } from "@tanstack/react-router";
import { Trash2Icon } from "lucide-react";

import { FileRow, FileThumbnail, isPreviewable } from "@/web/features/files";
import { cn } from "@/web/lib/cn";
import { Button } from "@/web/lib/ui/button";

import type { ChatMessage } from "../message-queries";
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

type MessageBubbleProps = { message: ChatMessage; isMine: boolean; onDelete?: () => void };

/** One message: text, its link and files; the team may delete it from the hover button. */
export function MessageBubble({ message, isMine, onDelete }: MessageBubbleProps) {
  const isPending = message.id.startsWith("pending-");

  return (
    <div className={cn("group flex items-center gap-1", isMine ? "flex-row-reverse" : "flex-row")}>
      <div
        className={cn(
          "flex max-w-[min(80%,36rem)] min-w-0 flex-col gap-1.5 rounded-2xl px-3.5 py-2",
          isMine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
          isPending && "opacity-64",
        )}
      >
        {message.deletedAt ? (
          <span className="italic opacity-72">Message supprimé</span>
        ) : (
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
            {message.files.map((file) =>
              isPreviewable(file.contentType) ? (
                <FileThumbnail file={file} key={file.id} />
              ) : (
                <div className="rounded-xl bg-background px-2.5 text-foreground" key={file.id}>
                  <FileRow file={file} />
                </div>
              ),
            )}
          </>
        )}
      </div>
      {onDelete && !message.deletedAt && !isPending && (
        <Button
          aria-label="Supprimer le message"
          className="opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
          onClick={onDelete}
          size="icon-xs"
          variant="ghost"
        >
          <Trash2Icon aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
