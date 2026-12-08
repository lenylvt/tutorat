import type { Dashboard } from "./dashboard-query";

export type AlertKind = Dashboard["alerts"][number]["kind"];

export const ALERT_KIND_LABELS = {
  request_unanswered: "Demande sans réponse",
  report: "Signalement",
  room_full: "Salle pleine",
  tutor_pending: "Tuteur à valider",
} satisfies Record<AlertKind, string>;
