import { Link } from "@tanstack/react-router";
import { ChevronRightIcon } from "@/web/lib/icons";

import { formatShortDay } from "@/web/lib/format";
import { Badge } from "@/web/lib/ui/badge";

import { RequestKindIcon } from "./request-kind-icon";
import type { MyRequest } from "./request-queries";
import { requestStatus } from "./request-status";

function summary(request: MyRequest) {
  if (request.kind === "chat") {
    return request.message ?? "Question par chat";
  }

  const days = [...new Set(request.slots.map((slot) => formatShortDay(slot.date)))];

  return `${days.slice(0, 3).join(", ")}${days.length > 3 ? "…" : ""}`;
}

/** A request in "Mes demandes": what kind, on what, when or what was asked, and its status. */
export function RequestRow({ request }: { request: MyRequest }) {
  const status = requestStatus(request);
  const isPending = request.id.startsWith("pending-");

  const content = (
    <>
      <RequestKindIcon kind={request.kind} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-medium">
          {request.subjectName} · {request.chapterTitle}
        </span>
        <span className="truncate text-muted-foreground text-sm">{summary(request)}</span>
      </span>
      <Badge variant={status.variant}>{isPending ? "Envoi…" : status.label}</Badge>
    </>
  );

  if (isPending) {
    return <div className="flex min-h-11 items-center gap-3 px-4 py-3">{content}</div>;
  }

  return (
    <Link
      className="flex min-h-11 items-center gap-3 px-4 py-3 hover:bg-black/4 focus-visible:bg-black/4 focus-visible:outline-none dark:hover:bg-white/6 dark:focus-visible:bg-white/6"
      params={{ requestId: request.id }}
      to="/demandes/$requestId"
    >
      {content}
      <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}
