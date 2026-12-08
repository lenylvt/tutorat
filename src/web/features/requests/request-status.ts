import { todayInParis } from "@/web/lib/today";

import type { MyRequest } from "./request-queries";

const STATUS = {
  open: { label: "En attente", variant: "info" },
  expired: { label: "Expirée", variant: "secondary" },
  accepted: { label: "Acceptée", variant: "success" },
  cancelled: { label: "Annulée", variant: "secondary" },
} as const;

/** An open request whose slots are all past can no longer be taken: it shows as expired. */
export function isExpired(request: MyRequest) {
  const firstDay = todayInParis();

  return request.status === "open" && request.slots.every((slot) => slot.date < firstDay);
}

export function requestStatus(request: MyRequest) {
  return STATUS[isExpired(request) ? "expired" : request.status];
}
