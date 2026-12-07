import { and, desc, eq, isNull } from "drizzle-orm";
import { Hono } from "hono";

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
} from "../../../shared/me";
import type { AppEnv } from "../../lib/app-env";
import { validate } from "../../lib/validate";
import { requireViewer } from "../../lib/viewer";
import { saveSchoolProfile } from "./service";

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
        personalEmail: profile.personalEmail === "" ? null : profile.personalEmail,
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
  // Read by the service worker when a payload-less push wakes it.
  .get("/notifications/latest", async (c) => {
    const viewer = requireViewer(c);

    const [latest] = await c
      .get("db")
      .select()
      .from(notifications)
      .where(eq(notifications.userId, viewer.id))
      .orderBy(desc(notifications.createdAt))
      .limit(1);

    return c.json(latest ?? null);
  });
