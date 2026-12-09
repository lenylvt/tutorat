import { isTeam } from "@/shared/roles";
import type { Role } from "@/shared/roles";
import { HandHelpingIcon } from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";

import { startActingFor } from "./switch-act-for";

type ActForButtonProps = { person: { id: string; name: string; roles: ReadonlyArray<Role> } };

/** "Agir pour Léa": the app as Léa sees it, where every action of hers is the team's to make. */
export function ActForButton({ person }: ActForButtonProps) {
  // A team member's rights are their own: nobody acts for them.
  if (isTeam(person.roles)) {
    return null;
  }

  const firstName = person.name.split(" ")[0] ?? person.name;

  return (
    <Button onClick={() => startActingFor({ id: person.id, name: person.name })}>
      <HandHelpingIcon aria-hidden="true" />
      Agir pour {firstName}
    </Button>
  );
}
