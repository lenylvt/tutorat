import { openHours } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";
import type { SchoolCalendarData } from "../../lib/schedule/school-calendar";
import { loadLessonCards } from "../lessons/lesson-cards";
import { loadAudiences } from "./load-audiences";

/**
 * Open Hours as lists show them: the lesson, its places and filters, and whether the viewer has a
 * seat. Only the teacher sees who signed up.
 */
export async function loadOpenHourCards(
  db: Db,
  calendar: SchoolCalendarData,
  lessonIds: ReadonlyArray<string>,
  viewerId: string,
) {
  if (lessonIds.length === 0) {
    return [];
  }

  const [cards, details, audiences] = await Promise.all([
    loadLessonCards(db, calendar, lessonIds),
    db.select().from(openHours).where(inList(openHours.lessonId, lessonIds)),
    loadAudiences(db, lessonIds),
  ]);

  return cards.flatMap(({ students, ...card }) => {
    const detail = details.find((row) => row.lessonId === card.id);
    const audience = audiences.get(card.id);

    if (!detail || !audience) {
      return [];
    }

    const seated = students.filter((student) => !student.isCancelled);
    const isTeacher = card.tutor.id === viewerId;

    return [
      {
        ...card,
        capacity: detail.capacity,
        description: detail.description,
        audience: audience.set,
        seatsTaken: seated.length,
        isSignedUp: seated.some((student) => student.id === viewerId),
        students: isTeacher ? seated : [],
      },
    ];
  });
}

export type OpenHourCard = Awaited<ReturnType<typeof loadOpenHourCards>>[number];
