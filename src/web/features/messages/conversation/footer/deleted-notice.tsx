import { RotateCcwIcon } from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";

import { useRestoreConversation } from "../../use-restore-conversation";

/** Where the composer was: only the team ever opens a deleted conversation. */
export function DeletedNotice({ conversationId }: { conversationId: string }) {
  const restore = useRestoreConversation();

  return (
    <div className="flex flex-col items-center gap-2 py-2 text-center">
      <p className="text-muted-foreground text-sm">
        Conversation supprimée : seule l’équipe la voit encore.
      </p>
      <Button onClick={() => restore(conversationId)} size="sm" variant="outline">
        <RotateCcwIcon aria-hidden="true" />
        Restaurer la conversation
      </Button>
    </div>
  );
}
