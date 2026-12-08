import { CalendarIcon, MessageCircleQuestionIcon } from "@/web/lib/icons";

import type { RequestKind } from "@/shared/requests";

/** A lesson or a question, told apart at a glance in lists. */
export function RequestKindIcon({ kind }: { kind: RequestKind }) {
  const Icon = kind === "chat" ? MessageCircleQuestionIcon : CalendarIcon;

  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
    >
      <Icon className="size-4" />
    </span>
  );
}
