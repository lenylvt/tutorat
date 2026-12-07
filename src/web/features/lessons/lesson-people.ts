import type { LessonCard } from "./lesson-queries";

/** Who the lesson is with, from where the viewer sits. */
export function lessonPeople(lesson: LessonCard, viewerId: string) {
  if (lesson.tutor.id === viewerId) {
    const present = lesson.students.filter((student) => !student.isCancelled);

    return present.length === 0 ? "Aucun élève" : present.map((student) => student.name).join(", ");
  }

  return `avec ${lesson.tutor.name}`;
}
