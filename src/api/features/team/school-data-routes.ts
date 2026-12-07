import { count, eq } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import {
  allowedEmails,
  classes,
  holidays,
  languages,
  periods,
  schoolYears,
  users,
} from "../../../shared/db/schema";
import { schoolYearSchema, holidaySchema, periodsSchema } from "../../../shared/team/calendar";
import {
  allowlistSchema,
  classSchema,
  languageSchema,
  reorderSchema,
} from "../../../shared/team/catalog";
import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import { requireAdministrator } from "../../lib/require-team";
import { validate } from "../../lib/validate";

/** Calendar, bell schedule, classes, languages and the access list: entered by the staff, never hard-coded. */
export const teamSchoolDataRoutes = new Hono<AppEnv>()
  .get("/calendar", async (c) => {
    requireAdministrator(c);

    const db = c.get("db");

    return c.json({
      years: await db.select().from(schoolYears).orderBy(schoolYears.startsOn),
      holidays: await db.select().from(holidays).orderBy(holidays.startsOn),
      periods: await db.select().from(periods).orderBy(periods.dayOfWeek, periods.number),
    });
  })
  .post("/years", validate("json", schoolYearSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");

    const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(schoolYears);

    const [year] = await db
      .insert(schoolYears)
      .values({ ...c.req.valid("json"), isCurrent: total === 0 })
      .returning();

    await audit(db, viewer.id, {
      action: "year.create",
      targetType: "school_year",
      targetId: year?.id,
      after: year,
    });

    return c.json(year, 201);
  })
  .patch("/years/:id", validate("json", schoolYearSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [year] = await db
      .update(schoolYears)
      .set(c.req.valid("json"))
      .where(eq(schoolYears.id, id))
      .returning();

    await audit(db, viewer.id, {
      action: "year.update",
      targetType: "school_year",
      targetId: id,
      after: year,
    });

    return c.json(year);
  })
  .post("/years/:id/current", async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    await db.update(schoolYears).set({ isCurrent: false });

    await db.update(schoolYears).set({ isCurrent: true }).where(eq(schoolYears.id, id));

    await audit(db, viewer.id, { action: "year.current", targetType: "school_year", targetId: id });

    return c.body(null, 204);
  })
  .post("/years/:id/holidays", validate("json", holidaySchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");

    const [holiday] = await db
      .insert(holidays)
      .values({ ...c.req.valid("json"), schoolYearId: c.req.param("id") })
      .returning();

    await audit(db, viewer.id, {
      action: "holiday.create",
      targetType: "holiday",
      targetId: holiday?.id,
      after: holiday,
    });

    return c.json(holiday, 201);
  })
  .patch("/holidays/:id", validate("json", holidaySchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [holiday] = await db
      .update(holidays)
      .set(c.req.valid("json"))
      .where(eq(holidays.id, id))
      .returning();

    await audit(db, viewer.id, {
      action: "holiday.update",
      targetType: "holiday",
      targetId: id,
      after: holiday,
    });

    return c.json(holiday);
  })
  .delete("/years/:id", async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [year] = await db.select().from(schoolYears).where(eq(schoolYears.id, id));

    if (year?.isCurrent) {
      throw new HTTPException(409, {
        message: "C’est l’année en cours : choisissez-en une autre avant de la supprimer.",
      });
    }

    // Its holidays go with it (cascade).
    await db.delete(schoolYears).where(eq(schoolYears.id, id));

    await audit(db, viewer.id, {
      action: "year.delete",
      targetType: "year",
      targetId: id,
      before: year,
    });

    return c.body(null, 204);
  })
  .delete("/holidays/:id", async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [before] = await db.delete(holidays).where(eq(holidays.id, id)).returning();

    await audit(db, viewer.id, {
      action: "holiday.delete",
      targetType: "holiday",
      targetId: id,
      before,
    });

    return c.body(null, 204);
  })
  .put("/periods", validate("json", periodsSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");

    const before = await db.select().from(periods);

    const next = c.req.valid("json").periods;

    await db.delete(periods);

    for (let start = 0; start < next.length; start += 20) {
      await db.insert(periods).values(next.slice(start, start + 20));
    }

    await audit(db, viewer.id, {
      action: "periods.update",
      targetType: "periods",
      before,
      after: next,
    });

    return c.body(null, 204);
  })
  .post("/classes", validate("json", classSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");

    const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(classes);

    const [created] = await db
      .insert(classes)
      .values({ ...c.req.valid("json"), position: total })
      .returning();

    await audit(db, viewer.id, {
      action: "class.create",
      targetType: "class",
      targetId: created?.id,
      after: created,
    });

    return c.json(created, 201);
  })
  .patch("/classes/:id", validate("json", classSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [updated] = await db
      .update(classes)
      .set(c.req.valid("json"))
      .where(eq(classes.id, id))
      .returning();

    await audit(db, viewer.id, {
      action: "class.update",
      targetType: "class",
      targetId: id,
      after: updated,
    });

    return c.json(updated);
  })
  .delete("/classes/:id", async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    // Pupils keep their account and level; they pick a class again from their profile.
    await db.update(users).set({ classId: null }).where(eq(users.classId, id));

    const [before] = await db.delete(classes).where(eq(classes.id, id)).returning();

    await audit(db, viewer.id, {
      action: "class.delete",
      targetType: "class",
      targetId: id,
      before,
    });

    return c.body(null, 204);
  })
  .put("/classes/order", validate("json", reorderSchema), async (c) => {
    requireAdministrator(c);

    const db = c.get("db");

    for (const [position, id] of c.req.valid("json").ids.entries()) {
      await db.update(classes).set({ position }).where(eq(classes.id, id));
    }

    return c.body(null, 204);
  })
  .post("/languages", validate("json", languageSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");

    const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(languages);

    const [language] = await db
      .insert(languages)
      .values({ ...c.req.valid("json"), position: total })
      .returning();

    await audit(db, viewer.id, {
      action: "language.create",
      targetType: "language",
      targetId: language?.id,
    });

    return c.json(language, 201);
  })
  .patch("/languages/:id", validate("json", languageSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [language] = await db
      .update(languages)
      .set(c.req.valid("json"))
      .where(eq(languages.id, id))
      .returning();

    await audit(db, viewer.id, {
      action: "language.update",
      targetType: "language",
      targetId: id,
      after: language,
    });

    return c.json(language);
  })
  .delete("/languages/:id", async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [before] = await db.delete(languages).where(eq(languages.id, id)).returning();

    await audit(db, viewer.id, {
      action: "language.delete",
      targetType: "language",
      targetId: id,
      before,
    });

    return c.body(null, 204);
  })
  .get("/allowlist", async (c) => {
    requireAdministrator(c);

    const rows = await c.get("db").select().from(allowedEmails).orderBy(allowedEmails.email);

    return c.json(rows.map((row) => row.email));
  })
  .put("/allowlist", validate("json", allowlistSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const emails = [...new Set(c.req.valid("json").emails)];

    await db.delete(allowedEmails);

    for (let start = 0; start < emails.length; start += 50) {
      await db
        .insert(allowedEmails)
        .values(emails.slice(start, start + 50).map((email) => ({ email })));
    }

    await audit(db, viewer.id, {
      action: "allowlist.replace",
      targetType: "allowlist",
      after: { count: emails.length },
    });

    return c.json({ count: emails.length });
  });
