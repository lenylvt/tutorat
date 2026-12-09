import { and, eq, gte } from "drizzle-orm";
import { Hono } from "hono";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";

import { formatClock, formatDay } from "../../../shared/calendar/format-day";
import { parisDate } from "../../../shared/calendar/paris-time";
import {
  conversations,
  lessonStudents,
  lessons,
  openHours,
  rooms,
} from "../../../shared/db/schema";
import { OPEN_HOURS_NAME } from "../../../shared/open-hours-name";
import { openHourRoomsQuerySchema, openHourSchema } from "../../../shared/open-hours";
import type { AppEnv } from "../../lib/app-env";
import type { Db } from "../../lib/db";
import { inBackground } from "../../lib/in-background";
import { availableRooms } from "../../lib/schedule/room-availability";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { validate } from "../../lib/validate";
import { requireActive, requireRole, requireViewer } from "../../lib/viewer";
import {
  addConversationMembers,
  removeConversationMember,
} from "../conversations/create-conversation";
import { publishLive } from "../live/publish-live";
import { notify } from "../notifications/notify";
import { audienceStudents } from "./audience-students";
import { createOpenHours } from "./create-open-hours";
import { isInAudience } from "./is-in-audience";
import { loadAudiences } from "./load-audiences";
import { loadOpenHourCards } from "./open-hour-cards";
import { takeSeat } from "./take-seat";
import { isTeamActing } from "../../lib/act-for";
import { visibleOpenHourIds } from "./visible-open-hours";

function requireTeacher(c: Context<AppEnv>) {
  requireRole(c, "teacher");

  const viewer = requireActive(c);

  if (viewer.tutorStatus !== "active") {
    throw new HTTPException(403, { message: "L’équipe n’a pas encore validé votre profil." });
  }

  return viewer;
}

/** An Open Hour a student may still join or leave: scheduled and not started. */
async function requireJoinable(db: Db, lessonId: string) {
  const [row] = await db
    .select({ lesson: lessons, capacity: openHours.capacity })
    .from(openHours)
    .innerJoin(lessons, eq(lessons.id, openHours.lessonId))
    .where(eq(openHours.lessonId, lessonId));

  if (!row) {
    throw new HTTPException(404, { message: "Séance introuvable." });
  }

  const calendar = await loadSchoolCalendar(db);

  const startsAt = calendar.timesOf(row.lesson, row.lesson.periodCount)?.startsAt;

  if (row.lesson.status !== "scheduled" || !startsAt || startsAt <= new Date()) {
    throw new HTTPException(409, { message: "Les inscriptions sont closes." });
  }

  return row;
}

async function lessonConversationId(db: Db, lessonId: string) {
  const [conversation] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(eq(conversations.lessonId, lessonId));

  return conversation?.id;
}

export const openHourRoutes = new Hono<AppEnv>()
  // What a student may join: upcoming, not started, and meant for them.
  .get("/", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    if (!viewer.roles.includes("student")) {
      return c.json([]);
    }

    const calendar = await loadSchoolCalendar(db);

    const cards = await loadOpenHourCards(
      db,
      calendar,
      await visibleOpenHourIds(db, viewer),
      viewer.id,
    );

    const now = new Date();

    return c.json(cards.filter((card) => card.startsAt !== null && card.startsAt > now));
  })
  .get("/mine", async (c) => {
    const viewer = requireRole(c, "teacher");
    const db = c.get("db");

    const own = await db
      .select({ lessonId: openHours.lessonId })
      .from(openHours)
      .innerJoin(lessons, eq(lessons.id, openHours.lessonId))
      .where(and(eq(lessons.tutorId, viewer.id), gte(lessons.date, parisDate(new Date()))));

    const calendar = await loadSchoolCalendar(db);

    const cards = await loadOpenHourCards(
      db,
      calendar,
      own.map((row) => row.lessonId),
      viewer.id,
    );

    const now = new Date();

    return c.json(cards.filter((card) => card.endsAt === null || card.endsAt > now));
  })
  .get("/rooms", validate("query", openHourRoomsQuerySchema), async (c) => {
    const viewer = requireTeacher(c);
    const db = c.get("db");
    const { date, periodNumber, periodCount } = c.req.valid("query");

    const free = await availableRooms(db, await loadSchoolCalendar(db), {
      slot: { date, periodNumber },
      periodCount,
      tutorId: viewer.id,
    });

    return c.json(free.map(({ id, name, seatsLeft }) => ({ id, name, seatsLeft })));
  })
  .post("/", validate("json", openHourSchema), async (c) => {
    const viewer = requireTeacher(c);
    const db = c.get("db");
    const input = c.req.valid("json");

    const calendar = await loadSchoolCalendar(db);

    const { lessonIds, dates, subject } = await createOpenHours(db, calendar, viewer, input);

    inBackground(
      c,
      (async () => {
        await publishLive(c.env, [viewer.id], ["open-hours", "lessons"]);

        const audience = (await loadAudiences(db, lessonIds.slice(0, 1))).values().next().value;

        const [room] = input.roomId
          ? await db.select({ name: rooms.name }).from(rooms).where(eq(rooms.id, input.roomId))
          : [];

        const start = calendar.periodOf({ date: input.date, periodNumber: input.periodNumber });
        const first = dates[0] ?? input.date;

        if (audience) {
          await notify(c.env, db, await audienceStudents(db, audience.resolved), "open_hour", {
            title: `${OPEN_HOURS_NAME} en ${subject.name}`,
            body: [
              `${formatDay(first)}${start ? ` à ${formatClock(start.startsAt)}` : ""}`,
              room?.name,
              `avec ${viewer.name}`,
              dates.length > 1 ? `${dates.length} semaines` : undefined,
            ]
              .filter((part) => part !== undefined)
              .join(" · "),
            link: "/open-hours",
          });
        }
      })(),
    );

    return c.json({ lessonIds }, 201);
  })
  .post("/:id/seat", async (c) => {
    requireRole(c, "student");

    const viewer = requireActive(c);
    const db = c.get("db");
    const lessonId = c.req.param("id");

    const { lesson, capacity } = await requireJoinable(db, lessonId);

    const audience = (await loadAudiences(db, [lessonId])).get(lessonId);

    const isTeam = isTeamActing(c);

    // The team seats a student outside the audience and past the last place.
    if (!isTeam && (!audience || !isInAudience(viewer, audience.resolved))) {
      throw new HTTPException(403, { message: "Cette séance ne vous est pas ouverte." });
    }

    if (!(await takeSeat(db, lessonId, viewer.id, isTeam ? Number.MAX_SAFE_INTEGER : capacity))) {
      throw new HTTPException(409, { message: "Toutes les places sont prises." });
    }

    const conversationId = await lessonConversationId(db, lessonId);

    if (conversationId) {
      await addConversationMembers(db, conversationId, [viewer.id]);
    }

    inBackground(
      c,
      publishLive(c.env, [viewer.id, lesson.tutorId], ["open-hours", "lessons", "conversations"]),
    );

    return c.body(null, 204);
  })
  .delete("/:id/seat", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");
    const lessonId = c.req.param("id");

    const { lesson } = await requireJoinable(db, lessonId);

    // The place goes back to the others: nothing to cancel, the student was never expected.
    await db
      .delete(lessonStudents)
      .where(and(eq(lessonStudents.lessonId, lessonId), eq(lessonStudents.studentId, viewer.id)));

    const conversationId = await lessonConversationId(db, lessonId);

    if (conversationId) {
      await removeConversationMember(db, conversationId, viewer.id);
    }

    inBackground(
      c,
      publishLive(c.env, [viewer.id, lesson.tutorId], ["open-hours", "lessons", "conversations"]),
    );

    return c.body(null, 204);
  });
