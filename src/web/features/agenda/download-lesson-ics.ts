import { buildIcs } from "@/shared/calendar/ics";
import { lessonIcsEvent } from "@/shared/calendar/lesson-ics-event";
import { downloadFile } from "@/web/lib/download/download-file";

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

  downloadFile(
    new Blob([buildIcs("Tutorat", [event], new Date())], { type: "text/calendar" }),
    `seance-${lesson.date}.ics`,
  );
}
