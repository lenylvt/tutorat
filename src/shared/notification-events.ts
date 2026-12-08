export const NOTIFICATION_EVENTS = [
  "request_new",
  "request_accepted",
  "request_waiting",
  "lesson_changed",
  "lesson_content",
  "reminder",
  "group_invite",
  "open_hour",
  "chat_request",
  "message",
  "team_alert",
  "team_broadcast",
] as const;

export type NotificationEvent = (typeof NOTIFICATION_EVENTS)[number];

export const EVENT_LABELS = {
  request_new: "Nouvelle demande pour moi",
  request_accepted: "Demande acceptée",
  request_waiting: "Demande toujours sans tuteur",
  lesson_changed: "Séance annulée ou déplacée",
  lesson_content: "Notes et fichiers d’une séance",
  reminder: "Rappels avant une séance",
  group_invite: "Invitation à un groupe",
  open_hour: "Nouvelles Open Hours pour moi",
  chat_request: "Demande de chat",
  message: "Nouveaux messages",
  team_alert: "Alertes de l’équipe",
  team_broadcast: "Messages de l’équipe",
} satisfies Record<NotificationEvent, string>;

/** A new Open Hour reaches whole levels: by e-mail only for those who ask for it. */
export function isEmailOnByDefault(event: NotificationEvent) {
  return event !== "open_hour";
}
