import { ArrowUpIcon, CameraIcon, XIcon } from "@/web/lib/icons";
import { useRef, useState } from "react";
import type { RefObject } from "react";

import { FilePicker, useUploads } from "@/web/features/files";
import { formatCountOf } from "@/web/lib/format";
import { Button } from "@/web/lib/ui/button";
import { Spinner } from "@/web/lib/ui/spinner";

import type { ChatMessage } from "../../message-queries";
import { useSendMessage } from "../use-send-message";
import { ReplyBanner } from "./reply-banner";

// Kept per tab, not per device: on a shared school computer the next person must not find it.
function draftKey(conversationId: string) {
  return `tutorat-draft-${conversationId}`;
}

/**
 * A pill at the bottom of the screen: attach, write, send. Enter sends, Shift+Enter adds a line,
 * Escape drops the reply, then leaves the field. Sending keeps the keyboard open.
 * An unsent message waits for the person's return to the conversation. A pasted image, or a photo
 * taken from the camera button on phones, is sent to the library and attached.
 */
export function MessageComposer({
  conversationId,
  onTyping,
  inputRef,
  replyingTo,
  onCancelReply,
}: {
  conversationId: string;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  replyingTo: ChatMessage | null;
  onCancelReply: () => void;
  /** Called as the person writes, for the others' "écrit…" line. */
  onTyping?: () => void;
}) {
  const send = useSendMessage(conversationId);
  const [body, setBody] = useState(() => sessionStorage.getItem(draftKey(conversationId)) ?? "");
  const [fileIds, setFileIds] = useState<Array<string>>([]);
  const cameraRef = useRef<HTMLInputElement>(null);

  const { uploads, send: upload } = useUploads(null, (uploaded) =>
    attach(uploaded.map((file) => file.id)),
  );

  const isEmpty = body.trim() === "" && fileIds.length === 0;
  const isUploading = uploads.length > 0;

  const uploadedPercent = Math.round(
    (uploads.reduce((total, current) => total + current.ratio, 0) / Math.max(uploads.length, 1)) *
      100,
  );

  function attach(ids: Array<string>) {
    setFileIds((current) => [...new Set([...current, ...ids])]);
  }

  function changeBody(next: string) {
    setBody(next);

    if (next.trim() !== "") {
      onTyping?.();
    }

    if (next === "") {
      sessionStorage.removeItem(draftKey(conversationId));
    } else {
      sessionStorage.setItem(draftKey(conversationId), next);
    }
  }

  function submit() {
    if (isEmpty || isUploading) {
      return;
    }

    send.mutate({
      body: body.trim(),
      fileIds,
      linkType: null,
      linkId: null,
      replyToId: replyingTo?.id ?? null,
    });

    changeBody("");

    onCancelReply();

    setFileIds([]);
  }

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();

        submit();
      }}
    >
      {replyingTo && <ReplyBanner message={replyingTo} onCancel={onCancelReply} />}
      {isUploading && (
        <p
          className="flex items-center gap-2 self-start rounded-full bg-muted px-3 py-0.5 text-sm tabular-nums"
          role="status"
        >
          <Spinner aria-hidden="true" />
          Envoi de {formatCountOf(uploads.length, "fichier")}… {uploadedPercent} %
        </p>
      )}
      {fileIds.length > 0 && (
        <p className="flex items-center gap-1 self-start rounded-full bg-muted py-0.5 ps-3 pe-1 text-sm">
          {fileIds.length} fichier{fileIds.length > 1 ? "s" : ""} joint
          {fileIds.length > 1 ? "s" : ""}
          <Button
            aria-label="Retirer les fichiers"
            onClick={() => setFileIds([])}
            size="icon-xs"
            variant="ghost"
          >
            <XIcon aria-hidden="true" />
          </Button>
        </p>
      )}
      <div className="flex items-end gap-1.5 rounded-3xl border bg-background p-1.5 shadow-xs/5 has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/24">
        <FilePicker isIconOnly label="Joindre un fichier" onPick={attach} />
        <input
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(event) => {
            const taken = [...(event.target.files ?? [])];

            event.target.value = "";

            if (taken.length > 0) {
              void upload(taken);
            }
          }}
          ref={cameraRef}
          tabIndex={-1}
          type="file"
        />
        {/* Phones only: on a computer the paperclip already opens the same file chooser. */}
        <Button
          aria-label="Prendre une photo"
          className="hidden rounded-full pointer-coarse:inline-flex"
          onClick={() => cameraRef.current?.click()}
          size="icon"
          variant="ghost"
        >
          <CameraIcon aria-hidden="true" />
        </Button>
        <textarea
          aria-label="Message"
          ref={inputRef}
          // Return sends: phone keyboards then label that key "Envoyer" instead of a line break.
          enterKeyHint="send"
          className="field-sizing-content max-h-40 min-h-9 flex-1 resize-none bg-transparent px-1 py-1.5 text-base outline-none placeholder:text-muted-foreground/72 sm:min-h-8 sm:py-1 sm:text-sm"
          maxLength={4000}
          onChange={(event) => changeBody(event.target.value)}
          onPaste={(event) => {
            const pasted = [...event.clipboardData.files];

            // Text copied from Word or a slide comes with a picture of itself: the text wins.
            if (pasted.length > 0 && event.clipboardData.getData("text/plain") === "") {
              event.preventDefault();

              void upload(pasted);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();

              if (replyingTo) {
                onCancelReply();
              } else {
                event.currentTarget.blur();
              }
            }

            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();

              submit();
            }
          }}
          placeholder="Message"
          rows={1}
          value={body}
        />
        <Button
          aria-label={
            isUploading
              ? "Attendez la fin de l’envoi des fichiers"
              : isEmpty
                ? "Écrivez un message pour l’envoyer"
                : "Envoyer"
          }
          className="rounded-full"
          disabled={isEmpty || isUploading}
          // The field keeps the focus, so a phone keyboard does not close between two messages.
          onPointerDown={(event) => event.preventDefault()}
          size="icon"
          type="submit"
        >
          <ArrowUpIcon aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}
