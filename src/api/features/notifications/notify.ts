import { and, count, eq, inArray, isNull, sql } from "drizzle-orm";

import {
  notificationPreferences,
  notifications,
  pushSubscriptions,
  userRoles,
  users,
} from "../../../shared/db/schema";
import type { LiveTopic } from "../../../shared/live";
import { isEmailOnByDefault } from "../../../shared/notification-events";
import type { NotificationEvent } from "../../../shared/notification-events";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";
import { sendMail } from "../../lib/mail";
import { renderMail } from "../../lib/render-mail";
import { sendPush } from "../../lib/web-push";
import { publishLive } from "../live/publish-live";

// Besides the bell, what each event changes on the recipient's screens.
const EVENT_TOPICS = {
  request_new: ["requests"],
  request_accepted: ["requests", "lessons"],
  request_waiting: ["requests"],
  lesson_changed: ["lessons", "requests"],
  lesson_content: ["lessons"],
  reminder: ["lessons"],
  group_invite: ["groups", "lessons"],
  open_hour: ["open-hours"],
  chat_request: ["chat-requests", "conversations"],
  message: ["conversations"],
  team_alert: ["team"],
  team_broadcast: [],
} satisfies Record<NotificationEvent, ReadonlyArray<LiveTopic>>;

type NotificationContent = { title: string; body: string; link?: string };

type Recipient = {
  userId: string;
  email: string | null;
  unreadCount: number;
  isPushEnabled: boolean;
  isEmailEnabled: boolean;
  subscriptions: Array<typeof pushSubscriptions.$inferSelect>;
};

/**
 * What delivery needs about each person, in four queries however many they are: a broadcast
 * reaches hundreds, and D1 caps the queries one Worker invocation may run.
 */
async function loadRecipients(db: Db, userIds: ReadonlyArray<string>, event: NotificationEvent) {
  const [preferences, subscriptions, people, unread] = await Promise.all([
    db
      .select()
      .from(notificationPreferences)
      .where(
        and(
          eq(notificationPreferences.event, event),
          inList(notificationPreferences.userId, userIds),
        ),
      ),
    db.select().from(pushSubscriptions).where(inList(pushSubscriptions.userId, userIds)),
    db.select({ id: users.id, email: users.email }).from(users).where(inList(users.id, userIds)),
    db
      .select({ userId: notifications.userId, unread: count() })
      .from(notifications)
      .where(and(inList(notifications.userId, userIds), isNull(notifications.readAt)))
      .groupBy(notifications.userId),
  ]);

  const unreadOf = new Map(unread.map((row) => [row.userId, row.unread]));

  const preferenceOf = new Map(preferences.map((preference) => [preference.userId, preference]));
  const emailOf = new Map(people.map((person) => [person.id, person.email]));

  return userIds.map(
    (userId) =>
      ({
        userId,
        email: emailOf.get(userId) ?? null,
        unreadCount: unreadOf.get(userId) ?? 0,
        isPushEnabled: preferenceOf.get(userId)?.isPushEnabled ?? true,
        isEmailEnabled: preferenceOf.get(userId)?.isEmailEnabled ?? isEmailOnByDefault(event),
        subscriptions: subscriptions.filter((subscription) => subscription.userId === userId),
      }) satisfies Recipient,
  );
}

async function deliver(
  env: Env,
  db: Db,
  recipient: Recipient,
  notificationId: string,
  content: NotificationContent,
) {
  let isPushed = false;

  if (recipient.isPushEnabled) {
    for (const subscription of recipient.subscriptions) {
      const result = await sendPush(env, subscription, {
        id: notificationId,
        title: content.title,
        body: content.body,
        link: content.link ?? "/accueil",
        unreadCount: recipient.unreadCount,
      });

      if (result === "gone") {
        await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, subscription.id));
      }

      isPushed ||= result === "sent";
    }
  }

  // Mail is the fallback, to the address the person signs in with.
  if (!isPushed && recipient.isEmailEnabled && recipient.email !== null) {
    await sendMail(env, {
      to: recipient.email,
      subject: content.title,
      ...renderMail({
        heading: content.title,
        paragraphs: [content.body],
        action: {
          label: "Ouvrir le tutorat",
          url: new URL(content.link ?? "/", env.APP_URL).href,
        },
        footnote:
          "Vous recevez ce mail car l’app n’a pas pu vous prévenir. Réglez vos notifications dans votre profil.",
      }),
    });
  }
}

/** Stores the notification for each person, then pushes it (or mails it) by their preferences. */
export async function notify(
  env: Env,
  db: Db,
  userIds: ReadonlyArray<string>,
  event: NotificationEvent,
  content: NotificationContent,
) {
  const recipients = [...new Set(userIds)];

  if (recipients.length === 0) {
    return;
  }

  // One statement per 500 people, the list bound as one JSON parameter: a row-per-value insert
  // binds six parameters a person, and D1 caps both parameters and queries per invocation.
  const idOf = new Map(recipients.map((userId) => [userId, crypto.randomUUID()]));

  for (let start = 0; start < recipients.length; start += 500) {
    const rows = recipients
      .slice(start, start + 500)
      .map((userId) => ({ id: idOf.get(userId), userId }));

    await db.run(sql`
      insert into ${notifications} (id, user_id, event, title, body, link)
      select json_extract(value, '$.id'), json_extract(value, '$.userId'), ${event},
        ${content.title}, ${content.body}, ${content.link ?? null}
      from json_each(${JSON.stringify(rows)})
    `);
  }

  // Open apps update first: push and mail only matter to people who are not looking.
  await publishLive(env, recipients, ["notifications", ...EVENT_TOPICS[event]]);

  const results = await Promise.allSettled(
    (await loadRecipients(db, recipients, event)).map(async (recipient) =>
      deliver(env, db, recipient, idOf.get(recipient.userId) ?? "", content),
    ),
  );

  for (const result of results) {
    if (result.status === "rejected") {
      console.error(result.reason);
    }
  }
}

/** Team members to alert: référents, plus staff when the alert is about rooms. */
export async function teamRecipients(db: Db, includeStaff: boolean) {
  const roles: Array<"referent" | "staff" | "admin"> = includeStaff
    ? ["referent", "staff"]
    : ["referent"];

  const rows = await db
    .select({ userId: userRoles.userId })
    .from(userRoles)
    .where(inArray(userRoles.role, roles));

  return rows.map((row) => row.userId);
}
