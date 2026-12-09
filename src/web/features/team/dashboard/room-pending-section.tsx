import { Link } from "@tanstack/react-router";

import { lessonWhen } from "@/web/lib/calendar/lesson-when";
import { LessonLink } from "@/web/features/links";
import { Section } from "@/web/lib/screen/section";
import { Button } from "@/web/lib/ui/button";

import type { Dashboard } from "./dashboard-query";

/** Group lessons whose room was taken, each one click away from its day in the planning. */
export function RoomPendingSection({ lessons }: { lessons: Dashboard["roomPending"] }) {
  return (
    <Section
      hint="Le créneau d’un groupe tombait dans une salle déjà prise : la séance attend dans la salle par défaut."
      isFlush
      title="Salles en attente"
    >
      {lessons.map((lesson) => (
        <div className="flex items-center gap-3 px-4 py-3" key={lesson.id}>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-medium tabular-nums">{lessonWhen(lesson)}</span>
            <span className="truncate">
              <LessonLink id={lesson.id}>{`${lesson.subjectName} · ${
                lesson.groupName ?? lesson.chapterTitle ?? ""
              }`}</LessonLink>
            </span>
            <span className="truncate text-muted-foreground text-sm">
              {lesson.roomName ?? "Sans salle"} · {lesson.tutor.name}
            </span>
          </div>
          <Button
            render={<Link search={{ date: lesson.date }} to="/equipe/planning" />}
            size="sm"
            variant="outline"
          >
            Placer
          </Button>
        </div>
      ))}
    </Section>
  );
}
