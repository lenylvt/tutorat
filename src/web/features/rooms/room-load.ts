import type { RoomPlanning } from "./room-queries";

type Lesson = RoomPlanning["lessons"][number];

/** People in these lessons: the students still coming, plus each lesson's tutor. */
export function seatCount(lessons: ReadonlyArray<Lesson>) {
  return lessons.reduce(
    (total, lesson) => total + lesson.students.filter((student) => !student.isCancelled).length + 1,
    0,
  );
}

/** The lessons in a room during a period, those that started earlier included. */
export function lessonsDuring(planning: RoomPlanning, roomId: string, periodNumber: number) {
  return planning.lessons.filter(
    (lesson) =>
      lesson.roomId === roomId &&
      lesson.periodNumber <= periodNumber &&
      periodNumber < lesson.periodNumber + lesson.periodCount,
  );
}

/** Rooms with more people than places on at least one period of the day. */
export function countFullRooms(planning: RoomPlanning) {
  return planning.rooms.filter((room) =>
    planning.periods.some(
      (period) => seatCount(lessonsDuring(planning, room.id, period.number)) > room.capacity,
    ),
  ).length;
}
