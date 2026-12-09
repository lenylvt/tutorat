type Period = { number: number; startsAt: string; endsAt: string };

type Lesson = { periodNumber: number; periodCount: number };

type StartPeriodsInput = {
  /** The bell schedule of the day, any order. */
  periods: ReadonlyArray<Period>;
  /** How many periods in a row the session lasts. */
  count: number;
  /** The teacher's lessons that day. */
  lessons: ReadonlyArray<Lesson>;
  /** "HH:MM" now when the day is today: a period already started cannot be opened. */
  nowTime: string | null;
};

/**
 * The periods a session of `count` periods can start on: the following ones exist that day, it
 * has not started, and none of its periods holds another lesson. The others are left out.
 */
export function startPeriods({ periods, count, lessons, nowTime }: StartPeriodsInput) {
  const byNumber = new Map(periods.map((period) => [period.number, period]));

  return periods
    .toSorted((a, b) => a.number - b.number)
    .flatMap((first) => {
      const numbers = Array.from({ length: count }, (_, offset) => first.number + offset);
      const last = byNumber.get(first.number + count - 1);

      const isBusy = lessons.some(
        (lesson) =>
          lesson.periodNumber < first.number + count &&
          first.number < lesson.periodNumber + lesson.periodCount,
      );

      const hasStarted = nowTime !== null && first.startsAt <= nowTime;

      if (!last || !numbers.every((number) => byNumber.has(number)) || isBusy || hasStarted) {
        return [];
      }

      return [{ number: first.number, startsAt: first.startsAt, endsAt: last.endsAt }];
    });
}
