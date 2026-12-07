import { Link } from "@tanstack/react-router";

import { canAdminister, isTeam } from "@/shared/roles";
import { useSession } from "@/web/features/session";

const LINK_CLASS = "font-medium underline-offset-4 hover:underline focus-visible:underline";

function useIsTeam() {
  const { viewer } = useSession();

  return viewer !== null && isTeam(viewer.roles);
}

function useCanAdminister() {
  const { viewer } = useSession();

  return viewer !== null && canAdminister(viewer.roles);
}

/** A person's name: a link to their file for the team, plain text for everyone else. */
export function PersonLink({ id, name }: { id: string; name: string }) {
  if (!useIsTeam()) {
    return <span className="font-medium">{name}</span>;
  }

  return (
    <Link className={LINK_CLASS} params={{ userId: id }} to="/equipe/personnes/$userId">
      {name}
    </Link>
  );
}

export function LessonLink({ id, children }: { id: string; children: string }) {
  return (
    <Link className={LINK_CLASS} params={{ lessonId: id }} to="/seances/$lessonId">
      {children}
    </Link>
  );
}

export function GroupLink({ id, name }: { id: string; name: string }) {
  return (
    <Link className={LINK_CLASS} params={{ groupId: id }} to="/groupes/$groupId">
      {name}
    </Link>
  );
}

export function ChapterLink({ id, title }: { id: string; title: string }) {
  if (!useIsTeam()) {
    return <span>{title}</span>;
  }

  return (
    <Link className={LINK_CLASS} params={{ chapterId: id }} to="/equipe/chapitres/$chapterId">
      {title}
    </Link>
  );
}

/** A room's file is for the staff and admin, who manage rooms; everyone else reads its name. */
export function RoomLink({ id, name }: { id: string; name: string }) {
  if (!useCanAdminister()) {
    return <span>{name}</span>;
  }

  return (
    <Link className={LINK_CLASS} params={{ roomId: id }} to="/equipe/salles/$roomId">
      {name}
    </Link>
  );
}
