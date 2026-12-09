import { and, eq } from "drizzle-orm";
import type { z } from "zod";

import { formatClock, formatDay } from "../../../../shared/calendar/format-day";
import { parisDate, parisTime } from "../../../../shared/calendar/paris-time";
import { lessonStudents, openHours, requests } from "../../../../shared/db/schema";
import type { bookingCheckSchema } from "../../../../shared/team/lesson-edits";
import type { Db } from "../../../lib/db";
import { availableRooms } from "../../../lib/schedule/room-availability";
import type { SchoolCalendarData } from "../../../lib/schedule/school-calendar";
import { loadTutorAvailability } from "../../../lib/schedule/tutor-availability";
import { getSettings } from "../../../lib/settings";
import { loadViewer } from "../../../lib/viewer";
import { isInAudience } from "../../open-hours/is-in-audience";
import { loadAudiences } from "../../open-hours/load-audiences";

type BookingCheck = z.infer<typeof bookingCheckSchema>;

type Person = NonNullable<Awaited<ReturnType<typeof loadViewer>>>;

async function seatedIn(db: Db, lessonId: string | null) {
  if (lessonId === null) {
    return [];
  }

  const seats = await db
    .select({ studentId: lessonStudents.studentId })
    .from(lessonStudents)
    .where(and(eq(lessonStudents.lessonId, lessonId), eq(lessonStudents.isCancelled, false)));

  return seats.map((seat) => seat.studentId);
}

function personWarnings(person: Person) {
  const warnings: Array<string> = [];

  if (person.suspension) {
    warnings.push(`${person.name} est suspendu.`);
  }

  return warnings;
}

async function exclusivityWarning(db: Db, booking: BookingCheck, tutorName: string) {
  if (booking.requestId === null) {
    return null;
  }

  const [request] = await db.select().from(requests).where(eq(requests.id, booking.requestId));

  if (
    !request?.targetTutorId ||
    request.targetTutorId === booking.tutorId ||
    !request.exclusiveUntil ||
    request.exclusiveUntil.getTime() <= Date.now()
  ) {
    return null;
  }

  const holder = await loadViewer(db, request.targetTutorId);

  return `L’élève avait choisi ${holder?.name ?? "un autre tuteur"}, qui la garde jusqu’au ${formatDay(parisDate(request.exclusiveUntil))} à ${formatClock(parisTime(request.exclusiveUntil))} : elle ira à ${tutorName}.`;
}

async function openHourWarnings(
  db: Db,
  lessonId: string | null,
  students: ReadonlyArray<Person>,
  total: number,
) {
  if (lessonId === null) {
    return [];
  }

  const [openHour] = await db.select().from(openHours).where(eq(openHours.lessonId, lessonId));

  if (!openHour) {
    return [];
  }

  const warnings: Array<string> = [];

  if (total > openHour.capacity) {
    warnings.push(`Les Open Hours ont ${openHour.capacity} places, il y aura ${total} élèves.`);
  }

  const audience = (await loadAudiences(db, [lessonId])).get(lessonId);

  for (const student of students) {
    if (audience && !isInAudience(student, audience.resolved)) {
      warnings.push(`${student.name} n’est pas dans le public de ces Open Hours.`);
    }
  }

  return warnings;
}

/**
 * Every rule a team booking gets past, in words: the team sees them before it confirms and may
 * still go ahead. What stays impossible (a clash, a holiday) is refused when it confirms instead.
 */
export async function bookingWarnings(db: Db, calendar: SchoolCalendarData, booking: BookingCheck) {
  const tutor = await loadViewer(db, booking.tutorId);

  if (!tutor) {
    return [];
  }

  const slot = { date: booking.date, periodNumber: booking.periodNumber };

  const seated = await seatedIn(db, booking.lessonId);

  const newIds = booking.studentIds.filter((id) => !seated.includes(id));
  const total = seated.length + newIds.length;

  const students = (await Promise.all(newIds.map(async (id) => loadViewer(db, id)))).flatMap(
    (student) => (student ? [student] : []),
  );

  const warnings = [...personWarnings(tutor), ...students.flatMap(personWarnings)];

  if (tutor.tutorStatus !== "active") {
    warnings.push(`${tutor.name} n’est pas encore validé comme tuteur.`);
  }

  const availability = await loadTutorAvailability(db, calendar, booking.date, booking.date);

  if (!availability.hasDeclared(tutor.id, slot, booking.periodCount)) {
    warnings.push(`${tutor.name} n’a pas mis de dispo à ce créneau.`);
  }

  if (total > tutor.maxStudents) {
    warnings.push(
      `${tutor.name} prend au plus ${tutor.maxStudents} élèves, il y en aura ${total}.`,
    );
  }

  if (booking.roomId !== null) {
    const rooms = await availableRooms(db, calendar, {
      slot,
      periodCount: booking.periodCount,
      tutorId: tutor.id,
      ignoreLessonId: booking.lessonId ?? undefined,
    });

    const room = rooms.find((candidate) => candidate.id === booking.roomId);

    if (!room) {
      warnings.push("La salle est fermée à ce créneau, ou pas ouverte à ce tuteur.");
    } else if (!room.isDefault && room.seatsLeft < total) {
      warnings.push(
        `${room.name} n’a plus que ${Math.max(room.seatsLeft, 0)} places pour ${total} élèves.`,
      );
    }
  }

  const times = calendar.timesOf(slot, booking.periodCount);

  const { minRequestDelayHours } = await getSettings(db);

  if (times && new Date(times.startsAt).getTime() - Date.now() < minRequestDelayHours * 3_600_000) {
    warnings.push(`La séance commence dans moins de ${minRequestDelayHours} h.`);
  }

  const exclusivity = await exclusivityWarning(db, booking, tutor.name);

  if (exclusivity) {
    warnings.push(exclusivity);
  }

  return [...warnings, ...(await openHourWarnings(db, booking.lessonId, students, total))];
}
