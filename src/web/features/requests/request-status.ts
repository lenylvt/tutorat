import { todayInParis } from "@/web/lib/today";

import type { MyRequest } from "./request-queries";

const STATUS = {
  open: { label: "En attente", variant: "info" },
  expired: { label: "Expirée", variant: "secondary" },
  accepted: { label: "Acceptée", variant: "success" },
  answered: { label: "Répondue", variant: "success" },
  cancelled: { label: "Annulée", variant: "secondary" },
} as const;

/** An open lesson request whose slots are all past can no longer be taken: it shows as expired. */
export function isExpired(request: MyRequest) {
  const firstDay = todayInParis();

  return (
    request.kind === "lesson" &&
    request.status === "open" &&
    request.slots.every((slot) => slot.date < firstDay)
  );
}

export function requestStatus(request: MyRequest) {
  if (isExpired(request)) {
    return STATUS.expired;
  }

  return request.kind === "chat" && request.status === "accepted"
    ? STATUS.answered
    : STATUS[request.status];
}
