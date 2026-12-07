export const NOTIFICATION_EVENTS = [
  "request_new",
  "request_accepted",
  "lesson_changed",
  "reminder",
  "group_invite",
  "chat_request",
  "message",
  "team_alert",
  "team_broadcast",
] as const;

export type NotificationEvent = (typeof NOTIFICATION_EVENTS)[number];

export const EVENT_LABELS = {
  request_new: "Nouvelle demande pour moi",
  request_accepted: "Demande acceptée",
  lesson_changed: "Séance annulée ou déplacée",
  reminder: "Rappels avant une séance",
  group_invite: "Invitation à un groupe",
  chat_request: "Demande de chat",
  message: "Nouveaux messages",
  team_alert: "Alertes de l’équipe",
  team_broadcast: "Messages de l’équipe",
} satisfies Record<NotificationEvent, string>;
