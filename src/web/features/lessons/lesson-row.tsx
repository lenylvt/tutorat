import { Link } from "@tanstack/react-router";
import { ChevronRightIcon } from "@/web/lib/icons";

import { OPEN_HOURS_NAME } from "@/shared/open-hours-name";
import { useViewer } from "@/web/features/session";
import { Badge } from "@/web/lib/ui/badge";

import type { LessonCard } from "./lesson-queries";
import { lessonPeople } from "./lesson-people";
import { lessonWhen } from "@/web/lib/calendar/lesson-when";

/** One lesson in a list: date and time, chapter, room and people; opens the lesson. */
export function LessonRow({ lesson }: { lesson: LessonCard }) {
  const viewer = useViewer();

  return (
    <Link
      className="flex min-h-11 items-center gap-3 px-4 py-3 outline-none hover:bg-accent/50 focus-visible:bg-accent/50"
      params={{ lessonId: lesson.id }}
      to="/seances/$lessonId"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium tabular-nums">{lessonWhen(lesson)}</span>
        <span className="truncate">
          {lesson.subjectName} ·{" "}
          {lesson.chapterTitle ?? lesson.groupName ?? (lesson.openHour ? OPEN_HOURS_NAME : "")}
        </span>
        <span className="truncate text-muted-foreground text-sm">
          {lesson.roomName ?? "Salle à venir"} · {lessonPeople(lesson, viewer.id)}
        </span>
      </span>
      {lesson.status === "cancelled" && <Badge variant="warning">Annulée</Badge>}
      {lesson.isRoomPending && lesson.status !== "cancelled" && (
        <Badge variant="info">Salle en attente</Badge>
      )}
      <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}
