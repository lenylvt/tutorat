import { useSession, useViewer } from "@/web/features/session";
import { HandHelpingIcon } from "@/web/lib/icons";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/web/lib/ui/alert";
import { Button } from "@/web/lib/ui/button";

import { stopActingFor } from "./switch-act-for";

/** Always on screen while the team acts for someone, so no one forgets whose app this is. */
export function ActForBanner() {
  const viewer = useViewer();
  const { actor } = useSession();

  if (actor === null) {
    return null;
  }

  return (
    <Alert variant="info">
      <HandHelpingIcon aria-hidden="true" />
      <AlertTitle>Vous agissez pour {viewer.name}</AlertTitle>
      <AlertDescription>
        Tout compte comme fait par {viewer.name}, qui est prévenu. Le journal garde votre nom.
      </AlertDescription>
      <AlertAction>
        <Button
          onClick={() => stopActingFor({ id: viewer.id, name: viewer.name })}
          size="sm"
          variant="outline"
        >
          Revenir à mon compte
        </Button>
      </AlertAction>
    </Alert>
  );
}
