import { OPEN_HOURS_NAME } from "../open-hours-name";
import type { IcsEvent } from "./ics";

/** What a lesson needs to become an agenda event: the API's card, or the app's copy of it. */
type AgendaLesson = {
  id: string;
  startsAt: Date | string | null;
  endsAt: Date | string | null;
  status: "scheduled" | "cancelled";
  subjectName: string;
  chapterTitle: string | null;
  groupName: string | null;
  roomName: string | null;
  roomDirections: string | null;
  isRoomPending: boolean;
  openHour: object | null;
  tutor: { id: string; name: string | null };
  students: ReadonlyArray<{ id: string; name: string | null; isCancelled: boolean }>;
};

function peopleLine(lesson: AgendaLesson, viewerId: string) {
  if (lesson.tutor.id !== viewerId) {
    return lesson.tutor.name ? `Avec ${lesson.tutor.name}` : null;
  }

  const names = lesson.students.flatMap((student) =>
    student.isCancelled || !student.name ? [] : [student.name],
  );

  return names.length > 0 ? `Élèves : ${names.join(", ")}` : null;
}

/**
 * The lesson as this person's agenda shows it; null while its periods have no times. A lesson they
 * no longer attend stays, cancelled, so a subscribed calendar removes it.
 */
export function lessonIcsEvent(lesson: AgendaLesson, viewerId: string, appUrl: string) {
  if (lesson.startsAt === null || lesson.endsAt === null) {
    return null;
  }

  const mySeat = lesson.students.find((student) => student.id === viewerId);
  const topic = lesson.chapterTitle ?? lesson.groupName;

  const event: IcsEvent = {
    uid: `${lesson.id}@tutorat`,
    startsAt: new Date(lesson.startsAt),
    endsAt: new Date(lesson.endsAt),
    summary: `${lesson.openHour ? OPEN_HOURS_NAME : "Tutorat"} · ${lesson.subjectName}`,
    location: lesson.roomName
      ? [lesson.roomName, lesson.roomDirections].filter(Boolean).join(" · ")
      : lesson.isRoomPending
        ? "Salle à confirmer"
        : null,
    description:
      [topic, peopleLine(lesson, viewerId)].filter((line) => line !== null).join("\n") || null,
    url: `${appUrl}/seances/${lesson.id}`,
    isCancelled: lesson.status === "cancelled" || mySeat?.isCancelled === true,
  };

  return event;
}
