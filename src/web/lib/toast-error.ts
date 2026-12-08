import { errorMessage, isRetryable } from "@/web/lib/api-call";
import { toastManager } from "@/web/lib/ui/toast";

/**
 * The error toast every failed action shows, with a retry when the action can be replayed and
 * replaying it can work (not after the server refused it).
 */
export function toastError(error: unknown, retry?: () => void) {
  if (retry && isRetryable(error)) {
    toastManager.add({
      type: "error",
      title: errorMessage(error),
      actionProps: { children: "Réessayer", onClick: retry },
    });

    return;
  }

  toastManager.add({ type: "error", title: errorMessage(error) });
}

export function toastSuccess(title: string, description?: string) {
  toastManager.add({ type: "success", title, description });
}

/** Confirms an action that can be taken back: the toast offers "Annuler" rather than a dialog asking first. */
export function toastUndo(title: string, undo: () => void) {
  toastManager.add({ type: "success", title, actionProps: { children: "Annuler", onClick: undo } });
}
