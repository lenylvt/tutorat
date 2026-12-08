import { and, eq, inArray } from "drizzle-orm";

import {
  notificationPreferences,
  notifications,
  pushSubscriptions,
  userRoles,
  users,
} from "../../../shared/db/schema";
import type { LiveTopic } from "../../../shared/live";
import type { NotificationEvent } from "../../../shared/notification-events";
import type { Db } from "../../lib/db";
import { sendMail } from "../../lib/mail";
import { renderMail } from "../../lib/render-mail";
import { sendPush } from "../../lib/web-push";
import { publishLive } from "../live/publish-live";

// Besides the bell, what each event changes on the recipient's screens.
const EVENT_TOPICS = {
  request_new: ["requests"],
  request_accepted: ["requests", "lessons"],
  lesson_changed: ["lessons", "requests"],
  lesson_content: ["lessons"],
  reminder: ["lessons"],
  group_invite: ["groups", "lessons"],
  chat_request: ["chat-requests", "conversations"],
  message: ["conversations"],
  team_alert: ["team"],
  team_broadcast: [],
} satisfies Record<NotificationEvent, ReadonlyArray<LiveTopic>>;

type NotificationContent = { title: string; body: string; link?: string };

async function deliver(
  env: Env,
  db: Db,
  userId: string,
  event: NotificationEvent,
  content: NotificationContent,
) {
  const [preference] = await db
    .select()
    .from(notificationPreferences)
    .where(
      and(eq(notificationPreferences.userId, userId), eq(notificationPreferences.event, event)),
    );

  const isPushEnabled = preference?.isPushEnabled ?? true;
  const isEmailEnabled = preference?.isEmailEnabled ?? true;
  let isPushed = false;

  if (isPushEnabled) {
    const subscriptions = await db
      .select()
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.userId, userId));

    for (const subscription of subscriptions) {
      const result = await sendPush(env, subscription.endpoint);

      if (result === "gone") {
        await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, subscription.id));
      }

      isPushed ||= result === "sent";
    }
  }

  // Mail is the fallback, to the address the person signs in with.
  if (!isPushed && isEmailEnabled) {
    const [user] = await db.select({ email: users.email }).from(users).where(eq(users.id, userId));

    if (user) {
      await sendMail(env, {
        to: user.email,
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

  for (let start = 0; start < recipients.length; start += 10) {
    await db.insert(notifications).values(
      recipients.slice(start, start + 10).map((userId) => ({
        userId,
        event,
        title: content.title,
        body: content.body,
        link: content.link ?? null,
      })),
    );
  }

  // Open apps update first: push and mail only matter to people who are not looking.
  await publishLive(env, recipients, ["notifications", ...EVENT_TOPICS[event]]);

  const results = await Promise.allSettled(
    recipients.map(async (userId) => deliver(env, db, userId, event, content)),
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
