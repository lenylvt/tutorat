import { and, asc, eq, gte, ne } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { parisDate } from "../../../shared/calendar/paris-time";
import { lessons, roomAccess, roomOpenings, rooms, users } from "../../../shared/db/schema";
import {
  planningQuerySchema,
  roomAccessSchema,
  roomOpeningsSchema,
  roomSchema,
} from "../../../shared/rooms";
import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import type { Db } from "../../lib/db";
import { requireAdministrator, requireTeam } from "../../lib/require-team";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { validate } from "../../lib/validate";
import { loadLessonCards } from "../lessons/lesson-cards";

// One study room receives every lesson without a choice: making one default unsets the others.
async function setDefaultRoom(db: Db, roomId: string) {
  await db.update(rooms).set({ isDefault: false }).where(ne(rooms.id, roomId));
}

export const roomRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    requireAdministrator(c);

    const db = c.get("db");

    return c.json({
      rooms: await db.select().from(rooms).orderBy(asc(rooms.name)),
      openings: await db.select().from(roomOpenings),
      access: await db.select().from(roomAccess),
    });
  })
  .post("/", validate("json", roomSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");

    const [room] = await db.insert(rooms).values(c.req.valid("json")).returning();

    if (!room) {
      throw new Error("Room not created");
    }

    if (room.isDefault) {
      await setDefaultRoom(db, room.id);
    }

    await audit(db, viewer.id, {
      action: "room.create",
      targetType: "room",
      targetId: room.id,
      after: room,
    });

    return c.json(room, 201);
  })
  .patch("/:id", validate("json", roomSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    const [before] = await db.select().from(rooms).where(eq(rooms.id, id));

    const [room] = await db
      .update(rooms)
      .set(c.req.valid("json"))
      .where(eq(rooms.id, id))
      .returning();

    if (!room) {
      throw new HTTPException(404, { message: "Salle introuvable." });
    }

    if (room.isDefault) {
      await setDefaultRoom(db, room.id);
    }

    await audit(db, viewer.id, {
      action: "room.update",
      targetType: "room",
      targetId: id,
      before,
      after: room,
    });

    return c.json(room);
  })
  .delete("/:id", async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");

    // Its lessons go back to "no room yet" and show in the planning to be placed again.
    await db
      .update(lessons)
      .set({ roomId: null, isRoomPending: true })
      .where(eq(lessons.roomId, id));

    const [before] = await db.delete(rooms).where(eq(rooms.id, id)).returning();

    await audit(db, viewer.id, { action: "room.delete", targetType: "room", targetId: id, before });

    return c.body(null, 204);
  })
  .put("/:id/openings", validate("json", roomOpeningsSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");
    const { openings } = c.req.valid("json");

    await db.delete(roomOpenings).where(eq(roomOpenings.roomId, id));

    for (let start = 0; start < openings.length; start += 20) {
      await db
        .insert(roomOpenings)
        .values(openings.slice(start, start + 20).map((opening) => ({ roomId: id, ...opening })))
        .onConflictDoNothing();
    }

    await audit(db, viewer.id, {
      action: "room.openings",
      targetType: "room",
      targetId: id,
      after: openings,
    });

    return c.body(null, 204);
  })
  .put("/:id/access", validate("json", roomAccessSchema), async (c) => {
    const viewer = requireAdministrator(c);
    const db = c.get("db");
    const id = c.req.param("id");
    const { tutorIds } = c.req.valid("json");

    await db.delete(roomAccess).where(eq(roomAccess.roomId, id));

    // Two parameters a row and D1 binds 100 at most: up to 500 tutors go in slices of 40.
    for (let start = 0; start < tutorIds.length; start += 40) {
      await db
        .insert(roomAccess)
        .values(tutorIds.slice(start, start + 40).map((tutorId) => ({ roomId: id, tutorId })));
    }

    await audit(db, viewer.id, {
      action: "room.access",
      targetType: "room",
      targetId: id,
      after: tutorIds,
    });

    return c.body(null, 204);
  })
  .get("/planning", validate("query", planningQuerySchema), async (c) => {
    requireTeam(c);

    const db = c.get("db");
    const { date } = c.req.valid("query");

    const calendar = await loadSchoolCalendar(db);

    const ids = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(and(eq(lessons.date, date), eq(lessons.status, "scheduled")));

    return c.json({
      date,
      week: calendar.weekOf(date),
      periods: calendar.periodsOn(date),
      rooms: await db.select().from(rooms).where(eq(rooms.active, true)).orderBy(asc(rooms.name)),
      lessons: await loadLessonCards(
        db,
        calendar,
        ids.map((row) => row.id),
      ),
    });
  })
  .get("/:id", async (c) => {
    requireAdministrator(c);

    const db = c.get("db");
    const id = c.req.param("id");

    const [room] = await db.select().from(rooms).where(eq(rooms.id, id));

    if (!room) {
      throw new HTTPException(404, { message: "Salle introuvable." });
    }

    const upcoming = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(and(eq(lessons.roomId, id), gte(lessons.date, parisDate(new Date()))))
      .orderBy(asc(lessons.date))
      .limit(60);

    return c.json({
      room,
      openings: await db.select().from(roomOpenings).where(eq(roomOpenings.roomId, id)),
      access: await db
        .select({ id: users.id, name: users.name })
        .from(roomAccess)
        .innerJoin(users, eq(users.id, roomAccess.tutorId))
        .where(eq(roomAccess.roomId, id)),
      lessons: await loadLessonCards(
        db,
        await loadSchoolCalendar(db),
        upcoming.map((row) => row.id),
      ),
    });
  });
