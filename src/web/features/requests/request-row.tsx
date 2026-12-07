import { Link } from "@tanstack/react-router";
import { ChevronRightIcon } from "lucide-react";

import { formatShortDay } from "@/web/lib/format";
import { Badge } from "@/web/lib/ui/badge";

import type { MyRequest } from "./request-queries";
import { requestStatus } from "./request-status";

/** A request in "Mes demandes": chapter, first slots, status. */
export function RequestRow({ request }: { request: MyRequest }) {
  const status = requestStatus(request);
  const isPending = request.id.startsWith("pending-");
  const days = [...new Set(request.slots.map((slot) => formatShortDay(slot.date)))];

  const content = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-medium">
          {request.subjectName} · {request.chapterTitle}
        </span>
        <span className="truncate text-muted-foreground text-sm">
          {days.slice(0, 3).join(", ")}
          {days.length > 3 ? "…" : ""}
        </span>
      </span>
      <Badge variant={status.variant}>{isPending ? "Envoi…" : status.label}</Badge>
    </>
  );

  if (isPending) {
    return <div className="flex min-h-11 items-center gap-3 px-4 py-3">{content}</div>;
  }

  return (
    <Link
      className="flex min-h-11 items-center gap-3 px-4 py-3 hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-none"
      params={{ requestId: request.id }}
      to="/demandes/$requestId"
    >
      {content}
      <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}
