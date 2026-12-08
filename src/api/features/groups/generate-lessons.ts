import { and, eq, gte, isNull } from "drizzle-orm";

import { addDays, dayOfWeek } from "../../../shared/calendar/iso-date";
import { parisDate } from "../../../shared/calendar/paris-time";
import {
  groupMembers,
  groupSchedules,
  groups,
  lessonStudents,
  lessons,
  rooms,
} from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";
import { availableRooms } from "../../lib/schedule/room-availability";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";

const HORIZON_DAYS = 28;
// Seats per insert: each binds three parameters, and D1 refuses more than 100 in a statement.
const SEAT_ROWS = 30;

/**
 * Keeps four rolling weeks of lessons for every active group (or one group), outside holidays.
 * The group's room is booked when it is free; otherwise the lesson goes to the study room,
 * marked "room pending" for the staff. Members who joined are seated in the future lessons.
 */
export async function generateGroupLessons(db: Db, onlyGroupId?: string) {
  const calendar = await loadSchoolCalendar(db);

  const today = parisDate(new Date());
  const until = addDays(today, HORIZON_DAYS);

  const activeGroups = await db
    .select()
    .from(groups)
    .where(
      onlyGroupId
        ? and(eq(groups.id, onlyGroupId), isNull(groups.archivedAt))
        : isNull(groups.archivedAt),
    );

  const [defaultRoom] = await db.select().from(rooms).where(eq(rooms.isDefault, true));

  for (const group of activeGroups) {
    const schedules = await db
      .select()
      .from(groupSchedules)
      .where(eq(groupSchedules.groupId, group.id));

    const members = await db
      .select({ studentId: groupMembers.studentId })
      .from(groupMembers)
      .where(and(eq(groupMembers.groupId, group.id), eq(groupMembers.status, "accepted")));

    const existing = await db
      .select()
      .from(lessons)
      .where(and(eq(lessons.groupId, group.id), gte(lessons.date, today)));

    // This runs every 15 minutes: only members not yet seated are inserted.
    const seated = new Set(
      (
        await db
          .select({ lessonId: lessonStudents.lessonId, studentId: lessonStudents.studentId })
          .from(lessonStudents)
          .where(
            inList(
              lessonStudents.lessonId,
              existing.map((lesson) => lesson.id),
            ),
          )
      ).map((seat) => `${seat.lessonId}:${seat.studentId}`),
    );

    for (let date = today; date <= until; date = addDays(date, 1)) {
      const week = calendar.weekOf(date);

      for (const schedule of schedules) {
        const isDue =
          week !== null &&
          schedule.dayOfWeek === dayOfWeek(date) &&
          (schedule.week === "both" || schedule.week === week);

        const times = calendar.timesOf({ date, periodNumber: schedule.periodNumber });

        if (!isDue || !times || times.startsAt <= new Date()) {
          continue;
        }

        let lesson = existing.find(
          (row) => row.date === date && row.periodNumber === schedule.periodNumber,
        );

        if (!lesson) {
          const free = schedule.roomId
            ? (
                await availableRooms(db, calendar, {
                  slot: { date, periodNumber: schedule.periodNumber },
                  periodCount: 1,
                  tutorId: null,
                })
              ).find((room) => room.id === schedule.roomId && room.seatsLeft >= members.length)
            : undefined;

          const [created] = await db
            .insert(lessons)
            .values({
              tutorId: group.tutorId,
              subjectId: group.subjectId,
              date,
              periodNumber: schedule.periodNumber,
              roomId: free?.id ?? defaultRoom?.id ?? null,
              isRoomPending: schedule.roomId !== null && !free,
              groupId: group.id,
            })
            .returning();

          lesson = created;

          if (created) {
            existing.push(created);
          }
        }

        if (lesson && lesson.status === "scheduled") {
          const lessonId = lesson.id;

          const unseated = members.filter(
            (member) => !seated.has(`${lessonId}:${member.studentId}`),
          );

          for (let start = 0; start < unseated.length; start += SEAT_ROWS) {
            await db
              .insert(lessonStudents)
              .values(
                unseated
                  .slice(start, start + SEAT_ROWS)
                  .map((member) => ({ lessonId, studentId: member.studentId })),
              )
              .onConflictDoNothing();
          }
        }
      }
    }
  }
}
