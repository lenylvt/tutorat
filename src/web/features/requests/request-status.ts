import type { MyRequest } from "./request-queries";

const STATUS = {
  open: { label: "En attente", variant: "info" },
  accepted: { label: "Acceptée", variant: "success" },
  cancelled: { label: "Annulée", variant: "secondary" },
} as const;

export function requestStatus(request: MyRequest) {
  return STATUS[request.status];
}
