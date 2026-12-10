import { XIcon } from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";

import type { ChatMessage } from "../../message-queries";

/** Over the composer while replying: whose message, how it starts, and a way to drop it. */
export function ReplyBanner({ message, onCancel }: { message: ChatMessage; onCancel: () => void }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border-s-4 border-s-primary bg-muted py-1.5 ps-3 pe-1.5">
      <p aria-live="polite" className="flex min-w-0 flex-1 flex-col text-sm">
        <span className="font-medium">Réponse à {message.authorName ?? "Compte supprimé"}</span>
        <span className="truncate text-muted-foreground">
          {message.body === "" ? "Pièce jointe" : message.body}
        </span>
      </p>
      <Button
        aria-label="Annuler la réponse"
        className="rounded-full"
        onClick={onCancel}
        onPointerDown={(event) => event.preventDefault()}
        size="icon-sm"
        variant="ghost"
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
