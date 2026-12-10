import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { isTeam } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { lessonWhen } from "@/web/lib/calendar/lesson-when";
import { CalendarIcon, ChevronRightIcon, LifeBuoyIcon, UsersRoundIcon } from "@/web/lib/icons";
import { Badge } from "@/web/lib/ui/badge";

import type { Conversation } from "../../message-queries";

const STRIP_CLASS =
  "flex min-h-11 items-center gap-2 border-t px-4 text-sm outline-none hover:bg-hover focus-visible:bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset lg:px-6";

function StripText({ title, detail }: { title: string; detail: ReactNode }) {
  return (
    <span className="min-w-0 flex-1 truncate">
      <span className="font-medium">{title}</span>
      <span className="text-muted-foreground"> · {detail}</span>
    </span>
  );
}

/** One line under the title that leads to what the conversation follows: the lesson, group or file. */
export function ConversationContextStrip({ conversation }: { conversation: Conversation }) {
  const viewer = useViewer();
  const { lesson, group, supportOwner } = conversation;

  if (lesson) {
    const place = [lesson.roomName, lesson.tutor.name].filter(Boolean).join(" · ");

    return (
      <Link className={STRIP_CLASS} params={{ lessonId: lesson.id }} to="/seances/$lessonId">
        <CalendarIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <StripText detail={place} title={lessonWhen(lesson)} />
        {lesson.status === "cancelled" && <Badge variant="error">Annulée</Badge>}
        <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    );
  }

  if (group) {
    return (
      <Link className={STRIP_CLASS} params={{ groupId: group.id }} to="/groupes/$groupId">
        <UsersRoundIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <StripText detail={`avec ${group.tutorName}`} title={group.name} />
        <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    );
  }

  // The person's own thread needs no reminder of who they are.
  if (supportOwner && supportOwner.id !== viewer.id && isTeam(viewer.roles)) {
    return (
      <Link
        className={STRIP_CLASS}
        params={{ userId: supportOwner.id }}
        to="/equipe/personnes/$userId"
      >
        <LifeBuoyIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <StripText detail={supportOwner.classCode ?? "Voir la fiche"} title={supportOwner.name} />
        {conversation.isAwaitingTeam && <Badge variant="warning">À répondre</Badge>}
        <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    );
  }

  return null;
}
