import { and, count, desc, eq, isNull } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import {
  classes,
  notificationPreferences,
  notifications,
  pushSubscriptions,
  users,
} from "../../../shared/db/schema";
import {
  notificationPreferencesSchema,
  profileSchema,
  pushSubscriptionSchema,
  schoolProfileSchema,
  teacherProfileSchema,
} from "../../../shared/me";
import type { AppEnv } from "../../lib/app-env";
import { inBackground } from "../../lib/in-background";
import { validate } from "../../lib/validate";
import { getFeatures } from "../../lib/settings";
import { requireActive, requireViewer } from "../../lib/viewer";
import { publishLive } from "../live/publish-live";
import { rolesForLevel } from "./roles-for-level";
import { saveTeacherProfile } from "./save-teacher-profile";
import { saveSchoolProfile } from "./service";
import { stopTutoring } from "./stop-tutoring";

export const meRoutes = new Hono<AppEnv>()
  .post("/accept-info", async (c) => {
    const viewer = requireViewer(c);

    await c
      .get("db")
      .update(users)
      .set({ infoAcceptedAt: new Date() })
      .where(eq(users.id, viewer.id));

    return c.body(null, 204);
  })
  .put("/school-profile", validate("json", schoolProfileSchema), async (c) => {
    const result = await saveSchoolProfile(c.get("db"), requireViewer(c), c.req.valid("json"));

    return c.json(result);
  })
  .put("/teacher-profile", validate("json", teacherProfileSchema), async (c) => {
    const result = await saveTeacherProfile(c.get("db"), requireViewer(c), c.req.valid("json"));

    return c.json(result);
  })
  // For a pupil who did not choose tutoring when signing up, or a première once the staff allows it.
  .post("/become-tutor", async (c) => {
    const viewer = requireActive(c);
    const db = c.get("db");

    if (
      !viewer.level ||
      !viewer.classId ||
      !rolesForLevel(viewer.level, await getFeatures(db), true).isTutor
    ) {
      throw new HTTPException(403, { message: "Le tutorat n’est pas ouvert à votre niveau." });
    }

    const result = await saveSchoolProfile(db, viewer, {
      level: viewer.level,
      track: viewer.track,
      classId: viewer.classId,
      name: viewer.name,
      wantsToTutor: true,
    });

    return c.json(result);
  })
  .post("/stop-tutoring", async (c) => {
    const viewer = requireViewer(c);

    if (!viewer.roles.includes("tutor")) {
      throw new HTTPException(409, { message: "Vous n’êtes pas tuteur." });
    }

    await stopTutoring(c.get("db"), viewer.id);

    inBackground(c, publishLive(c.env, [viewer.id], ["session", "requests"]));

    return c.body(null, 204);
  })
  .post("/complete-onboarding", async (c) => {
    const viewer = requireViewer(c);

    await c.get("db").update(users).set({ onboardedAt: new Date() }).where(eq(users.id, viewer.id));

    return c.body(null, 204);
  })
  .post("/skip-install", async (c) => {
    const viewer = requireViewer(c);

    await c
      .get("db")
      .update(users)
      .set({ installSkippedAt: new Date() })
      .where(eq(users.id, viewer.id));

    return c.body(null, 204);
  })
  .patch("/profile", validate("json", profileSchema), async (c) => {
    const viewer = requireViewer(c);
    const profile = c.req.valid("json");
    const db = c.get("db");

    const [schoolClass] = await db.select().from(classes).where(eq(classes.id, profile.classId));

    await db
      .update(users)
      .set({
        name: profile.name,
        classId: schoolClass?.id ?? viewer.classId,
        maxStudents: profile.maxStudents,
      })
      .where(eq(users.id, viewer.id));

    return c.body(null, 204);
  })
  .get("/notification-preferences", async (c) => {
    const viewer = requireViewer(c);

    const rows = await c
      .get("db")
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, viewer.id));

    return c.json(
      rows.map(({ event, isPushEnabled, isEmailEnabled }) => ({
        event,
        isPushEnabled,
        isEmailEnabled,
      })),
    );
  })
  .put("/notification-preferences", validate("json", notificationPreferencesSchema), async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    for (const preference of c.req.valid("json")) {
      await db
        .insert(notificationPreferences)
        .values({ userId: viewer.id, ...preference })
        .onConflictDoUpdate({
          target: [notificationPreferences.userId, notificationPreferences.event],
          set: {
            isPushEnabled: preference.isPushEnabled,
            isEmailEnabled: preference.isEmailEnabled,
          },
        });
    }

    return c.body(null, 204);
  })
  .post("/push-subscriptions", validate("json", pushSubscriptionSchema), async (c) => {
    const viewer = requireViewer(c);
    const { endpoint, keys } = c.req.valid("json");

    await c
      .get("db")
      .insert(pushSubscriptions)
      .values({ userId: viewer.id, endpoint, p256dh: keys.p256dh, auth: keys.auth })
      .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId: viewer.id } });

    return c.body(null, 201);
  })
  .get("/notifications", async (c) => {
    const viewer = requireViewer(c);

    const rows = await c
      .get("db")
      .select()
      .from(notifications)
      .where(eq(notifications.userId, viewer.id))
      .orderBy(desc(notifications.createdAt))
      .limit(50);

    return c.json(rows);
  })
  .post("/notifications/read-all", async (c) => {
    const viewer = requireViewer(c);

    await c
      .get("db")
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.userId, viewer.id), isNull(notifications.readAt)));

    return c.body(null, 204);
  })
  // Tapping a notification on the phone reads it, as opening it from the bell does.
  .post("/notifications/:id/read", async (c) => {
    const viewer = requireViewer(c);

    await c
      .get("db")
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.id, c.req.param("id")),
          eq(notifications.userId, viewer.id),
          isNull(notifications.readAt),
        ),
      );

    inBackground(c, publishLive(c.env, [viewer.id], ["notifications"]));

    return c.body(null, 204);
  })
  // For a push sent without content (before pushes carried their notification): the service
  // worker reads the newest one, and the unread count goes on the home-screen icon.
  .get("/notifications/latest", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    const [[latest], [unread]] = await Promise.all([
      db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, viewer.id))
        .orderBy(desc(notifications.createdAt))
        .limit(1),
      db
        .select({ total: count() })
        .from(notifications)
        .where(and(eq(notifications.userId, viewer.id), isNull(notifications.readAt))),
    ]);

    return c.json(latest ? { ...latest, unreadCount: unread?.total ?? 0 } : null);
  });
