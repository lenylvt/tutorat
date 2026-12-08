import { eq, inArray } from "drizzle-orm";

import {
  chapters,
  classes,
  groups,
  lessonStudents,
  lessons,
  openHours,
  rooms,
  subjects,
  users,
} from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { inBatches } from "../../lib/in-batches";
import type { SchoolCalendarData } from "../../lib/schedule/school-calendar";

/** Lessons with everything a list shows: times, subject, chapter, room, tutor and students. */
export async function loadLessonCards(
  db: Db,
  calendar: SchoolCalendarData,
  lessonIds: ReadonlyArray<string>,
) {
  if (lessonIds.length === 0) {
    return [];
  }

  const ids = [...new Set(lessonIds)];

  const rows = await inBatches(ids, async (batch) =>
    db
      .select({
        lesson: lessons,
        subjectName: subjects.name,
        chapterTitle: chapters.title,
        roomName: rooms.name,
        roomDirections: rooms.directions,
        tutorName: users.name,
        groupName: groups.name,
        openHourCapacity: openHours.capacity,
        openHourDescription: openHours.description,
      })
      .from(lessons)
      .innerJoin(subjects, eq(subjects.id, lessons.subjectId))
      .innerJoin(users, eq(users.id, lessons.tutorId))
      .leftJoin(chapters, eq(chapters.id, lessons.chapterId))
      .leftJoin(rooms, eq(rooms.id, lessons.roomId))
      .leftJoin(groups, eq(groups.id, lessons.groupId))
      .leftJoin(openHours, eq(openHours.lessonId, lessons.id))
      .where(inArray(lessons.id, batch)),
  );

  const seats = await inBatches(ids, async (batch) =>
    db
      .select({
        lessonId: lessonStudents.lessonId,
        id: users.id,
        name: users.name,
        classCode: classes.code,
        isCancelled: lessonStudents.isCancelled,
      })
      .from(lessonStudents)
      .innerJoin(users, eq(users.id, lessonStudents.studentId))
      .leftJoin(classes, eq(classes.id, users.classId))
      .where(inArray(lessonStudents.lessonId, batch)),
  );

  return rows
    .map((row) => {
      const times = calendar.timesOf(row.lesson, row.lesson.periodCount);

      return {
        id: row.lesson.id,
        date: row.lesson.date,
        periodNumber: row.lesson.periodNumber,
        periodCount: row.lesson.periodCount,
        startsAt: times?.startsAt ?? null,
        endsAt: times?.endsAt ?? null,
        status: row.lesson.status,
        subjectId: row.lesson.subjectId,
        subjectName: row.subjectName,
        chapterId: row.lesson.chapterId,
        chapterTitle: row.chapterTitle,
        roomId: row.lesson.roomId,
        roomName: row.roomName,
        roomDirections: row.roomDirections === "" ? null : row.roomDirections,
        isRoomPending: row.lesson.isRoomPending,
        groupId: row.lesson.groupId,
        groupName: row.groupName,
        openHour:
          row.openHourCapacity === null
            ? null
            : { capacity: row.openHourCapacity, description: row.openHourDescription },
        tutor: { id: row.lesson.tutorId, name: row.tutorName },
        students: seats.flatMap(({ lessonId, id, name, classCode, isCancelled }) =>
          lessonId === row.lesson.id ? [{ id, name, classCode, isCancelled }] : [],
        ),
        isArchived: row.lesson.archivedAt !== null,
      };
    })
    .toSorted((a, b) => a.date.localeCompare(b.date) || a.periodNumber - b.periodNumber);
}

export type LessonCard = Awaited<ReturnType<typeof loadLessonCards>>[number];
