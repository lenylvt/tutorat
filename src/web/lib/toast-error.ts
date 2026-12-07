import { errorMessage } from "@/web/lib/api-call";
import { toastManager } from "@/web/lib/ui/toast";

/** The error toast every failed action shows, with a retry when the action can be replayed. */
export function toastError(error: unknown, retry?: () => void) {
  if (retry) {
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
