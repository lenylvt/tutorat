import { BellRingIcon } from "@/web/lib/icons";

import { Button } from "@/web/lib/ui/button";
import { Spinner } from "@/web/lib/ui/spinner";

import { useEnablePush } from "./use-enable-push";

/** The device's push state in the profile: what to do next, whatever the permission is. */
export function EnablePushButton() {
  const { permission, isPending, enable } = useEnablePush();

  if (permission === "unsupported") {
    return (
      <p className="text-muted-foreground text-sm">
        Installez l’app sur l’écran d’accueil, puis ouvrez-la pour activer les notifications.
      </p>
    );
  }

  if (permission === "denied") {
    return (
      <p className="text-muted-foreground text-sm">
        Les notifications sont bloquées pour cette app. Autorisez-les dans les réglages du téléphone
        (Notifications, puis Tutorat), puis rouvrez l’app.
      </p>
    );
  }

  return (
    <Button
      className="self-start max-sm:self-stretch"
      disabled={isPending}
      onClick={enable}
      variant={permission === "granted" ? "outline" : "default"}
    >
      {isPending ? <Spinner aria-hidden="true" /> : <BellRingIcon aria-hidden="true" />}
      {permission === "granted" ? "Réactiver sur cet appareil" : "Activer les notifications ici"}
    </Button>
  );
}
