import { sql } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

import {
  LEVELS,
  TRACKS,
  ROLES,
  WEEKS,
  WEEK_RULES,
  TUTOR_STATUSES,
  REQUEST_STATUSES,
  REQUEST_KINDS,
  LESSON_STATUSES,
  INVITE_STATUSES,
  CONVERSATION_TYPES,
  CHAT_REQUEST_STATUSES,
  REPORT_STATUSES,
  OPEN_HOUR_AUDIENCE_KINDS,
  MESSAGE_REACTIONS,
} from "./column-values";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`);

const updatedAt = () =>
  integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .$onUpdate(() => new Date());

// ── Accounts (Better Auth tables, with the admin plugin's fields and our own) ──

export const users = sqliteTable(
  "users",
  {
    id: id(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
    image: text("image"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    // Better Auth admin plugin: "admin" lets the account revoke other people's sessions.
    role: text("role"),
    banned: integer("banned", { mode: "boolean" }),
    banReason: text("ban_reason"),
    banExpires: integer("ban_expires", { mode: "timestamp_ms" }),
    level: text("level", { enum: LEVELS }),
    track: text("track", { enum: TRACKS }),
    classId: text("class_id"),
    infoAcceptedAt: integer("info_accepted_at", { mode: "timestamp_ms" }),
    onboardedAt: integer("onboarded_at", { mode: "timestamp_ms" }),
    installSkippedAt: integer("install_skipped_at", { mode: "timestamp_ms" }),
    tutorStatus: text("tutor_status", { enum: TUTOR_STATUSES }).notNull().default("none"),
    maxStudents: integer("max_students").notNull().default(3),
  },
  (table) => [index("users_class_idx").on(table.classId)],
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: id(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonated_by"),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
);

export const accounts = sqliteTable(
  "accounts",
  {
    id: id(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp_ms" }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp_ms" }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("accounts_user_idx").on(table.userId)],
);

export const verifications = sqliteTable(
  "verifications",
  {
    id: id(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

export const userRoles = sqliteTable(
  "user_roles",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ROLES }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.role] })],
);

// ── School ──

export const schoolYears = sqliteTable("school_years", {
  id: id(),
  label: text("label").notNull(),
  startsOn: text("starts_on").notNull(),
  endsOn: text("ends_on").notNull(),
  // The Monday of the first week A; weeks then alternate, skipping holidays.
  firstWeekAOn: text("first_week_a_on").notNull(),
  isCurrent: integer("is_current", { mode: "boolean" }).notNull().default(false),
  archivedAt: integer("archived_at", { mode: "timestamp_ms" }),
});

export const holidays = sqliteTable("holidays", {
  id: id(),
  schoolYearId: text("school_year_id")
    .notNull()
    .references(() => schoolYears.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  startsOn: text("starts_on").notNull(),
  endsOn: text("ends_on").notNull(),
});

export const periods = sqliteTable(
  "periods",
  {
    id: id(),
    // 1 = Monday … 5 = Friday (6 = Saturday if the lycée opens).
    dayOfWeek: integer("day_of_week").notNull(),
    number: integer("number").notNull(),
    startsAt: text("starts_at").notNull(),
    endsAt: text("ends_at").notNull(),
  },
  (table) => [uniqueIndex("periods_day_number_idx").on(table.dayOfWeek, table.number)],
);

export const classes = sqliteTable("classes", {
  id: id(),
  name: text("name").notNull(),
  code: text("code").notNull(),
  level: text("level", { enum: LEVELS }).notNull(),
  track: text("track", { enum: TRACKS }),
  position: integer("position").notNull().default(0),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
});

// Filled by the staff when access is restricted to the lycée's list.
export const allowedEmails = sqliteTable("allowed_emails", {
  email: text("email").primaryKey(),
  createdAt: createdAt(),
});

// ── Programmes ──

export const subjects = sqliteTable("subjects", {
  id: id(),
  name: text("name").notNull(),
  // null = every track.
  track: text("track", { enum: TRACKS }),
  isOrientation: integer("is_orientation", { mode: "boolean" }).notNull().default(false),
  position: integer("position").notNull().default(0),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
});

export const chapters = sqliteTable(
  "chapters",
  {
    id: id(),
    subjectId: text("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    level: text("level", { enum: LEVELS }).notNull(),
    // null = every track (a 1re chapter can differ between générale and STMG).
    track: text("track", { enum: TRACKS }),
    position: integer("position").notNull().default(0),
    title: text("title").notNull(),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
  },
  (table) => [index("chapters_subject_idx").on(table.subjectId, table.level)],
);

// ── Tutors ──

export const tutorSubjects = sqliteTable(
  "tutor_subjects",
  {
    tutorId: text("tutor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    subjectId: text("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.tutorId, table.subjectId] })],
);

export const tutorChapters = sqliteTable(
  "tutor_chapters",
  {
    tutorId: text("tutor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chapterId: text("chapter_id")
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.tutorId, table.chapterId] }),
    index("tutor_chapters_chapter_idx").on(table.chapterId),
  ],
);

export const availabilities = sqliteTable(
  "availabilities",
  {
    tutorId: text("tutor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(),
    periodNumber: integer("period_number").notNull(),
    week: text("week", { enum: WEEKS }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tutorId, table.dayOfWeek, table.periodNumber, table.week] }),
  ],
);

export const availabilityExceptions = sqliteTable(
  "availability_exceptions",
  {
    id: id(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    // null = the whole day.
    periodNumber: integer("period_number"),
    isAvailable: integer("is_available", { mode: "boolean" }).notNull(),
  },
  (table) => [index("availability_exceptions_tutor_idx").on(table.tutorId, table.date)],
);

// ── Requests and lessons ──

export const requests = sqliteTable(
  "requests",
  {
    id: id(),
    studentId: text("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chapterId: text("chapter_id")
      .notNull()
      .references(() => chapters.id),
    kind: text("kind", { enum: REQUEST_KINDS }).notNull().default("lesson"),
    message: text("message"),
    targetTutorId: text("target_tutor_id").references(() => users.id),
    // Until then only the requested tutor sees it.
    exclusiveUntil: integer("exclusive_until", { mode: "timestamp_ms" }),
    status: text("status", { enum: REQUEST_STATUSES }).notNull().default("open"),
    lessonId: text("lesson_id"),
    // The chat a question was answered in.
    conversationId: text("conversation_id"),
    // Set once the request is shown to every matching tutor (at creation, or when exclusivity ends).
    broadcastAt: integer("broadcast_at", { mode: "timestamp_ms" }),
    alertedAt: integer("alerted_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (table) => [
    index("requests_status_idx").on(table.status),
    index("requests_student_idx").on(table.studentId),
    index("requests_lesson_idx").on(table.lessonId),
  ],
);

export const requestSlots = sqliteTable(
  "request_slots",
  {
    id: id(),
    requestId: text("request_id")
      .notNull()
      .references(() => requests.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    periodNumber: integer("period_number").notNull(),
  },
  (table) => [index("request_slots_request_idx").on(table.requestId)],
);

export const requestOffers = sqliteTable(
  "request_offers",
  {
    requestId: text("request_id")
      .notNull()
      .references(() => requests.id, { onDelete: "cascade" }),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // A tutor who passed on a request stops seeing it.
    status: text("status", { enum: ["declined"] }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.requestId, table.tutorId] })],
);

export const rooms = sqliteTable("rooms", {
  id: id(),
  name: text("name").notNull(),
  capacity: integer("capacity").notNull(),
  /** Where to find it, for students new to the building: "Bâtiment B, 2e étage". */
  directions: text("directions").notNull().default(""),
  isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
  // false = only the tutors listed in room_access.
  isOpenToAll: integer("is_open_to_all", { mode: "boolean" }).notNull().default(true),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
});

export const roomOpenings = sqliteTable(
  "room_openings",
  {
    roomId: text("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(),
    periodNumber: integer("period_number").notNull(),
    week: text("week", { enum: WEEK_RULES }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.roomId, table.dayOfWeek, table.periodNumber, table.week] }),
  ],
);

export const roomAccess = sqliteTable(
  "room_access",
  {
    roomId: text("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.roomId, table.tutorId] })],
);

export const groups = sqliteTable("groups", {
  id: id(),
  tutorId: text("tutor_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  subjectId: text("subject_id")
    .notNull()
    .references(() => subjects.id),
  createdAt: createdAt(),
  archivedAt: integer("archived_at", { mode: "timestamp_ms" }),
});

export const groupChapters = sqliteTable(
  "group_chapters",
  {
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    chapterId: text("chapter_id")
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.groupId, table.chapterId] })],
);

export const groupMembers = sqliteTable(
  "group_members",
  {
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status", { enum: INVITE_STATUSES }).notNull().default("invited"),
  },
  (table) => [
    primaryKey({ columns: [table.groupId, table.studentId] }),
    index("group_members_student_idx").on(table.studentId),
  ],
);

export const groupSchedules = sqliteTable("group_schedules", {
  id: id(),
  groupId: text("group_id")
    .notNull()
    .references(() => groups.id, { onDelete: "cascade" }),
  dayOfWeek: integer("day_of_week").notNull(),
  periodNumber: integer("period_number").notNull(),
  week: text("week", { enum: WEEK_RULES }).notNull(),
  roomId: text("room_id").references(() => rooms.id, { onDelete: "set null" }),
});

export const lessons = sqliteTable(
  "lessons",
  {
    id: id(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => users.id),
    chapterId: text("chapter_id").references(() => chapters.id),
    subjectId: text("subject_id")
      .notNull()
      .references(() => subjects.id),
    date: text("date").notNull(),
    periodNumber: integer("period_number").notNull(),
    periodCount: integer("period_count").notNull().default(1),
    roomId: text("room_id").references(() => rooms.id),
    // Group lessons whose room was taken land in the default room, flagged for the staff.
    isRoomPending: integer("is_room_pending", { mode: "boolean" }).notNull().default(false),
    groupId: text("group_id").references(() => groups.id, { onDelete: "set null" }),
    status: text("status", { enum: LESSON_STATUSES }).notNull().default("scheduled"),
    remindedDayBeforeAt: integer("reminded_day_before_at", { mode: "timestamp_ms" }),
    remindedHourBeforeAt: integer("reminded_hour_before_at", { mode: "timestamp_ms" }),
    archivedAt: integer("archived_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (table) => [
    index("lessons_date_idx").on(table.date, table.periodNumber),
    index("lessons_tutor_idx").on(table.tutorId),
    index("lessons_group_idx").on(table.groupId),
  ],
);

export const lessonStudents = sqliteTable(
  "lesson_students",
  {
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    requestId: text("request_id"),
    isCancelled: integer("is_cancelled", { mode: "boolean" }).notNull().default(false),
  },
  (table) => [
    primaryKey({ columns: [table.lessonId, table.studentId] }),
    index("lesson_students_student_idx").on(table.studentId),
  ],
);

// ── Open Hours ──

// A teacher's lesson that any student in its audience joins by themself, up to the capacity.
export const openHours = sqliteTable("open_hours", {
  lessonId: text("lesson_id")
    .primaryKey()
    .references(() => lessons.id, { onDelete: "cascade" }),
  capacity: integer("capacity").notNull(),
  description: text("description"),
  createdAt: createdAt(),
});

export const openHourAudiences = sqliteTable(
  "open_hour_audiences",
  {
    lessonId: text("lesson_id")
      .notNull()
      .references(() => openHours.lessonId, { onDelete: "cascade" }),
    kind: text("kind", { enum: OPEN_HOUR_AUDIENCE_KINDS }).notNull(),
    value: text("value").notNull(),
  },
  (table) => [primaryKey({ columns: [table.lessonId, table.kind, table.value] })],
);

export const lessonContents = sqliteTable("lesson_contents", {
  id: id(),
  lessonId: text("lesson_id")
    .notNull()
    .references(() => lessons.id, { onDelete: "cascade" }),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id),
  body: text("body").notNull(),
  createdAt: createdAt(),
});

export const cancellations = sqliteTable(
  "cancellations",
  {
    id: id(),
    lessonId: text("lesson_id").references(() => lessons.id, { onDelete: "cascade" }),
    requestId: text("request_id").references(() => requests.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    note: text("note"),
    createdAt: createdAt(),
  },
  (table) => [index("cancellations_lesson_idx").on(table.lessonId)],
);

// ── Chat ──

export const conversations = sqliteTable(
  "conversations",
  {
    id: id(),
    type: text("type", { enum: CONVERSATION_TYPES }).notNull(),
    lessonId: text("lesson_id").references(() => lessons.id, { onDelete: "cascade" }),
    groupId: text("group_id").references(() => groups.id, { onDelete: "cascade" }),
    // Support: the user the thread is about.
    ownerId: text("owner_id").references(() => users.id, { onDelete: "cascade" }),
    lastMessageAt: integer("last_message_at", { mode: "timestamp_ms" }),
    archivedAt: integer("archived_at", { mode: "timestamp_ms" }),
    // Deleting only hides: members no longer see the thread, the team still can, nothing is erased.
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
    deletedById: text("deleted_by_id"),
    createdAt: createdAt(),
  },
  (table) => [
    index("conversations_lesson_idx").on(table.lessonId),
    index("conversations_group_idx").on(table.groupId),
    index("conversations_owner_idx").on(table.ownerId),
  ],
);

export const conversationMembers = sqliteTable(
  "conversation_members",
  {
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lastReadAt: integer("last_read_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    primaryKey({ columns: [table.conversationId, table.userId] }),
    index("conversation_members_user_idx").on(table.userId),
  ],
);

export const messages = sqliteTable(
  "messages",
  {
    id: id(),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id),
    body: text("body").notNull(),
    // Support answers from the team are signed with the member's name.
    isFromTeam: integer("is_from_team", { mode: "boolean" }).notNull().default(false),
    linkType: text("link_type", { enum: ["lesson", "chapter", "file"] }),
    linkId: text("link_id"),
    // The message this one answers, in the same conversation. No foreign key: a thread is only
    // ever removed whole, and D1 would have to rebuild the table to add one.
    replyToId: text("reply_to_id"),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (table) => [index("messages_conversation_idx").on(table.conversationId, table.createdAt)],
);

export const messageReactions = sqliteTable(
  "message_reactions",
  {
    messageId: text("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reaction: text("reaction", { enum: MESSAGE_REACTIONS }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.messageId, table.userId, table.reaction] })],
);

export const chatRequests = sqliteTable("chat_requests", {
  id: id(),
  fromId: text("from_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  toId: text("to_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  message: text("message"),
  status: text("status", { enum: CHAT_REQUEST_STATUSES }).notNull().default("pending"),
  createdAt: createdAt(),
});

// ── Files ──

export const files = sqliteTable(
  "files",
  {
    id: id(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    r2Key: text("r2_key").notNull().unique(),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    subjectId: text("subject_id").references(() => subjects.id),
    isUploaded: integer("is_uploaded", { mode: "boolean" }).notNull().default(false),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (table) => [index("files_owner_idx").on(table.ownerId)],
);

export const fileLinks = sqliteTable(
  "file_links",
  {
    id: id(),
    fileId: text("file_id")
      .notNull()
      .references(() => files.id, { onDelete: "cascade" }),
    targetType: text("target_type", { enum: ["lesson", "message", "group", "request"] }).notNull(),
    targetId: text("target_id").notNull(),
  },
  (table) => [index("file_links_target_idx").on(table.targetType, table.targetId)],
);

// ── Team ──

export const reports = sqliteTable("reports", {
  id: id(),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id),
  lessonId: text("lesson_id").references(() => lessons.id, { onDelete: "set null" }),
  body: text("body").notNull(),
  status: text("status", { enum: REPORT_STATUSES }).notNull().default("open"),
  resolvedById: text("resolved_by_id").references(() => users.id),
  archivedAt: integer("archived_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
});

export const suspensions = sqliteTable("suspensions", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  // null = until lifted by hand.
  endsOn: text("ends_on"),
  internalReason: text("internal_reason").notNull(),
  messageToUser: text("message_to_user").notNull(),
  createdById: text("created_by_id")
    .notNull()
    .references(() => users.id),
  liftedAt: integer("lifted_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
});

export const alerts = sqliteTable("alerts", {
  id: id(),
  kind: text("kind", {
    enum: ["request_unanswered", "report", "room_full", "tutor_pending"],
  }).notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  body: text("body").notNull(),
  resolvedAt: integer("resolved_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
});

export const auditLog = sqliteTable(
  "audit_log",
  {
    id: id(),
    actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    before: text("before", { mode: "json" }),
    after: text("after", { mode: "json" }),
    createdAt: createdAt(),
  },
  (table) => [index("audit_log_target_idx").on(table.targetType, table.targetId)],
);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
});

export const featureFlags = sqliteTable("feature_flags", {
  key: text("key").primaryKey(),
  isEnabled: integer("is_enabled", { mode: "boolean" }).notNull(),
});

// ── Notifications ──

export const pushSubscriptions = sqliteTable("push_subscriptions", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: createdAt(),
});

/** A person's secret calendar address: calendar apps read it without a session. */
export const calendarFeeds = sqliteTable("calendar_feeds", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  createdAt: createdAt(),
});

export const notificationPreferences = sqliteTable(
  "notification_preferences",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    event: text("event").notNull(),
    isPushEnabled: integer("is_push_enabled", { mode: "boolean" }).notNull().default(true),
    isEmailEnabled: integer("is_email_enabled", { mode: "boolean" }).notNull().default(true),
  },
  (table) => [primaryKey({ columns: [table.userId, table.event] })],
);

export const notifications = sqliteTable(
  "notifications",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    event: text("event").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    link: text("link"),
    readAt: integer("read_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (table) => [index("notifications_user_idx").on(table.userId, table.createdAt)],
);
