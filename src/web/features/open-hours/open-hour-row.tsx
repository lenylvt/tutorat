import { Link } from "@tanstack/react-router";
import { ChevronRightIcon } from "@/web/lib/icons";

import { lessonWhen } from "@/web/lib/calendar/lesson-when";
import { useSchool } from "@/web/features/session";
import { formatCountOf } from "@/web/lib/format";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { audienceSummary } from "./audience-summary";
import type { OpenHourCard } from "./open-hours-queries";
import { useSeat } from "./use-seat";

function placesLeft(card: OpenHourCard) {
  const left = card.capacity - card.seatsTaken;

  return left <= 0 ? "Complet" : formatCountOf(left, "place libre", "places libres");
}

/** For a student: when, what, where and with whom, and the button that takes or gives back a place. */
export function OpenHourRow({ card }: { card: OpenHourCard }) {
  const seat = useSeat();
  const isFull = card.seatsTaken >= card.capacity;

  return (
    <div className="flex min-h-11 flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium tabular-nums">{lessonWhen(card)}</span>
        <span className="truncate">
          {card.subjectName}
          {card.chapterTitle && ` · ${card.chapterTitle}`} · {card.tutor.name}
        </span>
        <span className="truncate text-muted-foreground text-sm">
          {card.roomName ?? "Salle à venir"} · {placesLeft(card)}
        </span>
        {card.description && (
          <span className="text-muted-foreground text-sm">{card.description}</span>
        )}
      </span>
      {card.isSignedUp ? (
        <Button
          onClick={() => seat.mutate({ lessonId: card.id, isJoining: false })}
          variant="outline"
        >
          Me désinscrire
        </Button>
      ) : (
        <Button
          disabled={isFull}
          onClick={() => seat.mutate({ lessonId: card.id, isJoining: true })}
        >
          {isFull ? "Complet" : "M’inscrire"}
        </Button>
      )}
    </div>
  );
}

/** For the teacher: the session and how full it is; opens the lesson, its chat and its notes. */
export function TeacherOpenHourRow({ card }: { card: OpenHourCard }) {
  const school = useSchool();

  return (
    <Link
      className="flex min-h-11 items-center gap-3 px-4 py-3 outline-none hover:bg-accent/50 focus-visible:bg-accent/50"
      params={{ lessonId: card.id }}
      to="/seances/$lessonId"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium tabular-nums">{lessonWhen(card)}</span>
        <span className="truncate">
          {card.subjectName}
          {card.chapterTitle && ` · ${card.chapterTitle}`}
        </span>
        <span className="truncate text-muted-foreground text-sm">
          {card.roomName ?? "Sans salle"} · {audienceSummary(card.audience, school)}
        </span>
      </span>
      <Badge
        className="tabular-nums"
        variant={card.seatsTaken >= card.capacity ? "info" : "outline"}
      >
        <span aria-hidden="true">
          {card.seatsTaken}/{card.capacity}
        </span>
        <span className="sr-only">
          {formatCountOf(card.seatsTaken, "inscrit")} sur {formatCountOf(card.capacity, "place")}
        </span>
      </Badge>
      <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}
