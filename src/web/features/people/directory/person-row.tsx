import { identifiantOf } from "@/shared/auth";
import { Link } from "@tanstack/react-router";

import { LEVEL_LABELS, TRACK_LABELS, hasTrack } from "@/shared/levels";
import { ROLE_LABELS } from "@/shared/roles";
import { formatAgo } from "@/web/lib/format";
import { Badge } from "@/web/lib/ui/badge";
import { Checkbox } from "@/web/lib/ui/checkbox";

import type { Person } from "../people-queries";

function schoolLine(person: Person) {
  if (!person.level) {
    return null;
  }

  const track = hasTrack(person.level) && person.track ? ` ${TRACK_LABELS[person.track]}` : "";

  return `${LEVEL_LABELS[person.level]}${track}${person.classCode ? ` · ${person.classCode}` : ""}`;
}

type PersonRowProps = {
  person: Person;
  isSelected: boolean;
  onSelectedChange: (isSelected: boolean) => void;
};

/** One person: name and school line, e-mail and last visit, then what needs the team's eye. */
export function PersonRow({ person, isSelected, onSelectedChange }: PersonRowProps) {
  const school = schoolLine(person);

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Checkbox
        aria-label={`Sélectionner ${person.name}`}
        checked={isSelected}
        onCheckedChange={onSelectedChange}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          className="truncate font-medium hover:underline"
          params={{ userId: person.id }}
          title={person.name}
          to="/equipe/personnes/$userId"
        >
          {person.name}
          {school && <span className="font-normal text-muted-foreground"> · {school}</span>}
        </Link>
        <span
          className="truncate text-muted-foreground text-sm"
          title={identifiantOf(person.email)}
        >
          {identifiantOf(person.email)}
          {person.lastSeenAt && ` · vu ${formatAgo(person.lastSeenAt)}`}
        </span>
      </div>
      <div className="hidden flex-wrap justify-end gap-1 sm:flex">
        {person.roles
          .filter((role) => role !== "student")
          .map((role) => (
            <Badge key={role} variant="secondary">
              {ROLE_LABELS[role]}
            </Badge>
          ))}
        {person.tutorStatus === "pending" && <Badge variant="info">Tuteur à valider</Badge>}
        {person.isSuspended && <Badge variant="warning">Suspendu</Badge>}
      </div>
    </div>
  );
}
