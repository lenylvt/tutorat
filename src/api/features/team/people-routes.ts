import { and, eq, inArray, isNull, ne } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { allowedEmails, sessions, suspensions, userRoles, users } from "../../../shared/db/schema";
import { ROLES } from "../../../shared/db/column-values";
import { canChangeRole } from "../../../shared/roles";
import {
  bulkActionSchema,
  personUpdateSchema,
  suspensionSchema,
} from "../../../shared/team/people";
import { availabilitiesSchema, tutorChaptersSchema } from "../../../shared/tutor";
import type { AppEnv } from "../../lib/app-env";
import type { Db } from "../../lib/db";
import { audit } from "../../lib/audit";
import { inBackground } from "../../lib/in-background";
import { requireAdministrator, requireTeam } from "../../lib/require-team";
import { validate } from "../../lib/validate";
import { disconnectLive, publishLive } from "../live/publish-live";
import { notify } from "../notifications/notify";
import { replaceAvailabilities, replaceTutorChapters } from "../tutor/tutor-offer";
import { liftSuspensions, replaceRoles, suspendPerson } from "./apply-suspension";
import { loadPeopleDirectory } from "./people-directory";
import { loadPersonFile } from "./person-file";

async function requirePerson(db: Db, id: string) {
  const [person] = await db.select({ id: users.id }).from(users).where(eq(users.id, id));

  if (!person) {
    throw new HTTPException(404, { message: "Personne introuvable." });
  }
}

export const teamPeopleRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    requireTeam(c);

    return c.json(await loadPeopleDirectory(c.get("db")));
  })
  .get("/:id", async (c) => {
    const viewer = requireTeam(c);

    const file = await loadPersonFile(c.get("db"), c.req.param("id"), viewer.id);

    if (!file) {
      throw new HTTPException(404, { message: "Personne introuvable." });
    }

    return c.json(file);
  })
  .patch("/:id", validate("json", personUpdateSchema), async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");
    const id = c.req.param("id");
    const update = c.req.valid("json");

    const [before] = await db.select().from(users).where(eq(users.id, id));

    const currentRoles = (await db.select().from(userRoles).where(eq(userRoles.userId, id))).map(
      (row) => row.role,
    );

    if (!before) {
      throw new HTTPException(404, { message: "Personne introuvable." });
    }

    const { roles, ...profile } = update;

    const changedRoles = ROLES.filter(
      (role) => roles.includes(role) !== currentRoles.includes(role),
    );

    if (changedRoles.some((role) => !canChangeRole(viewer.roles, role))) {
      throw new HTTPException(403, { message: "Seul l’admin change les rôles de l’équipe." });
    }

    if (profile.email !== before.email) {
      const [taken] = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.email, profile.email));

      if (taken) {
        throw new HTTPException(409, {
          message: `Cette adresse est déjà celle de ${taken.name}.`,
        });
      }

      // The new address may sign in; the old one stops being let in for this person.
      await db.delete(allowedEmails).where(eq(allowedEmails.email, before.email));

      await db.insert(allowedEmails).values({ email: profile.email }).onConflictDoNothing();
    }

    await db.update(users).set(profile).where(eq(users.id, id));

    if (changedRoles.length > 0) {
      await replaceRoles(db, id, roles);
    }

    inBackground(c, publishLive(c.env, [id], ["session"]));

    await audit(db, viewer.id, {
      action: "user.update",
      targetType: "user",
      targetId: id,
      before: { ...before, roles: currentRoles },
      after: update,
    });

    return c.body(null, 204);
  })
  .post("/:id/suspensions", validate("json", suspensionSchema), async (c) => {
    const viewer = requireTeam(c);

    await suspendPerson(c.get("db"), viewer.id, c.req.param("id"), c.req.valid("json"));

    return c.body(null, 201);
  })
  .patch("/:id/suspensions/:suspensionId", validate("json", suspensionSchema), async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");
    const userId = c.req.param("id");
    const change = c.req.valid("json");

    const [updated] = await db
      .update(suspensions)
      .set(change)
      .where(
        and(
          eq(suspensions.id, c.req.param("suspensionId")),
          eq(suspensions.userId, userId),
          isNull(suspensions.liftedAt),
        ),
      )
      .returning();

    if (!updated) {
      throw new HTTPException(404, { message: "Cette suspension est déjà levée." });
    }

    inBackground(c, publishLive(c.env, [userId], ["session"]));

    await audit(db, viewer.id, {
      action: "user.suspension_update",
      targetType: "user",
      targetId: userId,
      after: change,
    });

    return c.body(null, 204);
  })
  .post("/:id/suspensions/lift", async (c) => {
    const viewer = requireTeam(c);

    await liftSuspensions(c.get("db"), viewer.id, [c.req.param("id")]);

    return c.body(null, 204);
  })
  .post("/:id/suspensions/:suspensionId/lift", async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");

    await db
      .update(suspensions)
      .set({ liftedAt: new Date() })
      .where(
        and(
          eq(suspensions.id, c.req.param("suspensionId")),
          eq(suspensions.userId, c.req.param("id")),
        ),
      );

    await audit(db, viewer.id, {
      action: "user.unsuspend",
      targetType: "user",
      targetId: c.req.param("id"),
    });

    return c.body(null, 204);
  })
  .put("/:id/chapters", validate("json", tutorChaptersSchema), async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");
    const id = c.req.param("id");
    const { chapterIds } = c.req.valid("json");

    await requirePerson(db, id);

    await replaceTutorChapters(db, id, chapterIds);

    await audit(db, viewer.id, {
      action: "tutor.chapters",
      targetType: "user",
      targetId: id,
      after: chapterIds,
    });

    inBackground(c, publishLive(c.env, [id], ["tutor", "requests"]));

    return c.body(null, 204);
  })
  .put("/:id/availabilities", validate("json", availabilitiesSchema), async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");
    const id = c.req.param("id");
    const { slots } = c.req.valid("json");

    await requirePerson(db, id);

    await replaceAvailabilities(db, id, slots);

    await audit(db, viewer.id, {
      action: "tutor.availabilities",
      targetType: "user",
      targetId: id,
      after: slots,
    });

    inBackground(c, publishLive(c.env, [id], ["tutor"]));

    return c.body(null, 204);
  })
  .post("/:id/sign-out", async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");

    await db.delete(sessions).where(eq(sessions.userId, c.req.param("id")));

    inBackground(c, disconnectLive(c.env, [c.req.param("id")]));

    await audit(db, viewer.id, {
      action: "user.sign_out",
      targetType: "user",
      targetId: c.req.param("id"),
    });

    return c.body(null, 204);
  })
  .post("/sign-out-everyone", async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");

    const signedOut = await db
      .delete(sessions)
      .where(ne(sessions.userId, viewer.id))
      .returning({ userId: sessions.userId });

    inBackground(
      c,
      disconnectLive(
        c.env,
        signedOut.map((session) => session.userId),
      ),
    );

    await audit(db, viewer.id, { action: "everyone.sign_out", targetType: "user" });

    return c.body(null, 204);
  })
  .post("/bulk", validate("json", bulkActionSchema), async (c) => {
    const viewer = requireTeam(c);
    const db = c.get("db");
    const { userIds, action } = c.req.valid("json");

    if (action.type === "notify") {
      inBackground(
        c,
        notify(c.env, db, userIds, "team_broadcast", { title: action.title, body: action.body }),
      );

      await audit(db, viewer.id, {
        action: "bulk.notify",
        targetType: "user",
        after: { userIds, title: action.title },
      });

      return c.json({ affected: userIds.length });
    }

    if (action.type === "suspend") {
      for (const userId of userIds) {
        await suspendPerson(db, viewer.id, userId, action.suspension);
      }

      return c.json({ affected: userIds.length });
    }

    if (action.type === "unsuspend") {
      await liftSuspensions(db, viewer.id, userIds);

      return c.json({ affected: userIds.length });
    }

    if (
      (action.type === "addRole" || action.type === "removeRole") &&
      !canChangeRole(viewer.roles, action.role)
    ) {
      throw new HTTPException(403, { message: "Seul l’admin change les rôles de l’équipe." });
    }

    for (let start = 0; start < userIds.length; start += 80) {
      const batch = userIds.slice(start, start + 80);

      if (action.type === "setClass") {
        await db.update(users).set({ classId: action.classId }).where(inArray(users.id, batch));
      }

      if (action.type === "setTutorStatus") {
        await db
          .update(users)
          .set({ tutorStatus: action.tutorStatus })
          .where(inArray(users.id, batch));
      }

      if (action.type === "addRole") {
        // Two parameters a row: half a batch stays under D1's 100.
        for (const half of [batch.slice(0, 40), batch.slice(40)]) {
          if (half.length > 0) {
            await db
              .insert(userRoles)
              .values(half.map((userId) => ({ userId, role: action.role })))
              .onConflictDoNothing();
          }
        }
      }

      if (action.type === "addRole" && action.role === "teacher") {
        await db.update(users).set({ tutorStatus: "active" }).where(inArray(users.id, batch));
      }

      if (action.type === "removeRole") {
        await db
          .delete(userRoles)
          .where(and(inArray(userRoles.userId, batch), eq(userRoles.role, action.role)));
      }

      if (action.type === "addRole" || action.type === "removeRole") {
        if (action.role === "admin") {
          await db
            .update(users)
            .set({ role: action.type === "addRole" ? "admin" : "user" })
            .where(inArray(users.id, batch));
        }
      }
    }

    await audit(db, viewer.id, {
      action: `bulk.${action.type}`,
      targetType: "user",
      after: { userIds, action },
    });

    return c.json({ affected: userIds.length });
  });
