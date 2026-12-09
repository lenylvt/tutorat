import { dayOfWeek } from "./iso-date";

type Schedule = { dayOfWeek: number; periodNumber: number; week: "A" | "B" | "both" };

type BusyLesson = { date: string; periodNumber: number; periodCount: number };

/** How far ahead group lessons are generated, so how far ahead a schedule is checked for clashes. */
export const GROUP_HORIZON_DAYS = 28;

/**
 * The first of the tutor's lessons a weekly schedule would land on: same weekday, a school week
 * the schedule runs in, and a period the lesson covers. Undefined when the schedule is free.
 */
export function scheduleClash(
  schedule: Schedule,
  busy: ReadonlyArray<BusyLesson>,
  weekOf: (date: string) => "A" | "B" | null,
) {
  return busy.find((lesson) => {
    const week = weekOf(lesson.date);

    return (
      week !== null &&
      (schedule.week === "both" || schedule.week === week) &&
      dayOfWeek(lesson.date) === schedule.dayOfWeek &&
      lesson.periodNumber <= schedule.periodNumber &&
      schedule.periodNumber < lesson.periodNumber + lesson.periodCount
    );
  });
}
