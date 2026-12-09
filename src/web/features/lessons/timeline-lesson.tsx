import { Link } from "@tanstack/react-router";

import { OPEN_HOURS_NAME } from "@/shared/open-hours-name";
import { useViewer } from "@/web/features/session";
import { ChevronRightIcon, DoorOpenIcon, UsersRoundIcon } from "@/web/lib/icons";
import { Badge } from "@/web/lib/ui/badge";

import { lessonPeople } from "./lesson-people";
import type { LessonCard } from "./lesson-queries";

const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

function clock(at: string | null) {
  return at ? timeFormat.format(new Date(at)) : "";
}

/** One lesson on the day's timeline: its hours on the left, what and where on the right. */
export function TimelineLesson({ lesson }: { lesson: LessonCard }) {
  const viewer = useViewer();
  const topic = lesson.groupName ?? lesson.chapterTitle ?? (lesson.openHour ? OPEN_HOURS_NAME : "");

  return (
    <li className="relative">
      <Link
        className="group flex items-stretch gap-3 rounded-lg px-2 py-2 outline-none hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring"
        params={{ lessonId: lesson.id }}
        to="/seances/$lessonId"
      >
        <span className="flex w-12 shrink-0 flex-col pt-0.5 text-sm tabular-nums">
          <span className="font-medium">{clock(lesson.startsAt)}</span>
          <span className="text-muted-foreground">{clock(lesson.endsAt)}</span>
        </span>
        {/* The bar spans the lesson's length: longer sessions read as longer at a glance. */}
        <span aria-hidden="true" className="w-1 shrink-0 rounded-full bg-primary" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate font-medium">
              {lesson.subjectName}
              {topic && <span className="font-normal text-muted-foreground"> · {topic}</span>}
            </span>
            {lesson.isRoomPending && <Badge variant="info">Salle en attente</Badge>}
          </span>
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-muted-foreground text-sm">
            <span className="flex min-w-0 items-center gap-1">
              <DoorOpenIcon aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">{lesson.roomName ?? "Salle à venir"}</span>
            </span>
            <span className="flex min-w-0 items-center gap-1">
              <UsersRoundIcon aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">{lessonPeople(lesson, viewer.id)}</span>
            </span>
          </span>
        </span>
        <ChevronRightIcon
          aria-hidden="true"
          className="size-4 shrink-0 self-center text-muted-foreground"
        />
      </Link>
    </li>
  );
}
