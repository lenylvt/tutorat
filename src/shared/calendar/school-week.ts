import { addDays, mondayOf } from "./iso-date";

export type SchoolCalendar = {
  startsOn: string;
  endsOn: string;
  firstWeekAOn: string;
  holidays: Array<{ startsOn: string; endsOn: string }>;
};

export function isHoliday(date: string, calendar: SchoolCalendar) {
  return calendar.holidays.some((holiday) => date >= holiday.startsOn && date <= holiday.endsOn);
}

// A week counts for A/B when at least one weekday of it is a school day.
function isSchoolWeek(monday: string, calendar: SchoolCalendar) {
  return [0, 1, 2, 3, 4].some((offset) => !isHoliday(addDays(monday, offset), calendar));
}

/**
 * Week "A" or "B" of a school day, or null when the lycée is closed (weekend, holiday, outside the year).
 * Weeks alternate from the first week A and skip holiday weeks.
 */
export function weekOf(date: string, calendar: SchoolCalendar) {
  if (date < calendar.startsOn || date > calendar.endsOn || isHoliday(date, calendar)) {
    return null;
  }

  const firstMonday = mondayOf(calendar.firstWeekAOn);
  const monday = mondayOf(date);

  if (monday < firstMonday) {
    return null;
  }

  let schoolWeeks = 0;

  for (let week = firstMonday; week < monday; week = addDays(week, 7)) {
    if (isSchoolWeek(week, calendar)) {
      schoolWeeks += 1;
    }
  }

  return schoolWeeks % 2 === 0 ? "A" : "B";
}
