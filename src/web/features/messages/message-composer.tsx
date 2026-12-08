import { ArrowUpIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { FilePicker } from "@/web/features/files";
import { Button } from "@/web/lib/ui/button";

import { useSendMessage } from "./use-send-message";

// Kept per tab, not per device: on a shared school computer the next person must not find it.
function draftKey(conversationId: string) {
  return `tutorat-draft-${conversationId}`;
}

/**
 * A pill at the bottom of the screen: attach, write, send. Enter sends, Shift+Enter adds a line.
 * An unsent message waits for the person's return to the conversation.
 */
export function MessageComposer({ conversationId }: { conversationId: string }) {
  const send = useSendMessage(conversationId);
  const [body, setBody] = useState(() => sessionStorage.getItem(draftKey(conversationId)) ?? "");
  const [fileIds, setFileIds] = useState<Array<string>>([]);
  const isEmpty = body.trim() === "" && fileIds.length === 0;

  function changeBody(next: string) {
    setBody(next);

    if (next === "") {
      sessionStorage.removeItem(draftKey(conversationId));
    } else {
      sessionStorage.setItem(draftKey(conversationId), next);
    }
  }

  function submit() {
    if (isEmpty) {
      return;
    }

    send.mutate({ body: body.trim(), fileIds, linkType: null, linkId: null });

    changeBody("");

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
        <FilePicker
          isIconOnly
          label="Joindre un fichier"
          onPick={(picked) => setFileIds((current) => [...new Set([...current, ...picked])])}
        />
        <textarea
          aria-label="Message"
          // Return sends: phone keyboards then label that key "Envoyer" instead of a line break.
          enterKeyHint="send"
          className="field-sizing-content max-h-40 min-h-9 flex-1 resize-none bg-transparent px-1 py-1.5 text-base outline-none placeholder:text-muted-foreground/72 sm:min-h-8 sm:py-1 sm:text-sm"
          maxLength={4000}
          onChange={(event) => changeBody(event.target.value)}
          onKeyDown={(event) => {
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
          aria-label={isEmpty ? "Écrivez un message pour l’envoyer" : "Envoyer"}
          className="rounded-full"
          disabled={isEmpty}
          size="icon"
          type="submit"
        >
          <ArrowUpIcon aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}
