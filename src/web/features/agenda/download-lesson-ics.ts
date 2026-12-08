import { buildIcs } from "@/shared/calendar/ics";
import { lessonIcsEvent } from "@/shared/calendar/lesson-ics-event";

type AgendaLesson = Parameters<typeof lessonIcsEvent>[0] & { date: string };

/**
 * One lesson as an .ics file: the phone offers to add it to its calendar. For people who would
 * rather not subscribe to all their lessons.
 */
export function downloadLessonIcs(lesson: AgendaLesson, viewerId: string) {
  const event = lessonIcsEvent(lesson, viewerId, window.location.origin);

  if (!event) {
    return;
  }

  const file = new Blob([buildIcs("Tutorat", [event], new Date())], { type: "text/calendar" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");

  link.href = url;

  link.download = `seance-${lesson.date}.ics`;

  link.click();

  // The download starts from the click; the address can go once that task is over.
  window.setTimeout(() => URL.revokeObjectURL(url));
}
