// The allowed values of the schema's enum columns, kept apart so the browser never loads Drizzle.
export const LEVELS = ["2nde", "1re", "tle", "alumni"] as const;
export const TRACKS = ["generale", "stmg"] as const;
export const ROLES = ["admin", "staff", "referent", "teacher", "tutor", "student"] as const;
// Teachers do everything tutors do, and also open Open Hours sessions any matching student joins.
export const TUTORING_ROLES = ["teacher", "tutor"] as const;
export const WEEKS = ["A", "B"] as const;
export const WEEK_RULES = ["A", "B", "both"] as const;
export const TUTOR_STATUSES = ["none", "pending", "active"] as const;
export const REQUEST_STATUSES = ["open", "accepted", "cancelled"] as const;
// A lesson booked on a period, or a question answered in a chat by the first tutor who takes it.
export const REQUEST_KINDS = ["lesson", "chat"] as const;
export const LESSON_STATUSES = ["scheduled", "cancelled"] as const;
export const INVITE_STATUSES = ["invited", "accepted", "declined"] as const;
export const CONVERSATION_TYPES = ["lesson", "group", "direct", "support"] as const;
export const CHAT_REQUEST_STATUSES = ["pending", "accepted", "declined"] as const;
export const SUSPENSION_KINDS = ["suspended", "blocked"] as const;
export const REPORT_STATUSES = ["open", "resolved"] as const;
// Who an Open Hour is shown to: each kind listed narrows it; a kind left empty lets everyone in.
export const OPEN_HOUR_AUDIENCE_KINDS = ["level", "track", "class", "chapter"] as const;
// A few fixed reactions rather than any emoji: they read at a glance and need no picker.
export const MESSAGE_REACTIONS = ["like", "love", "laugh", "wow"] as const;
