import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { canTutor } from "@/shared/roles";
import { EnablePushButton } from "@/web/features/push";
import { useSession, useViewer } from "@/web/features/session";
import { Button } from "@/web/lib/ui/button";
import { CardPanel } from "@/web/lib/ui/card";
import { Spinner } from "@/web/lib/ui/spinner";

import { InstallOffer } from "./install-offer";
import { isRunningInstalled } from "./install-platform";
import { useFinishOnboarding } from "./onboarding-mutations";

/** Last step: install the app; tutors cannot skip it when the staff made it required. */
export function InstallStep() {
  const viewer = useViewer();
  const { settings } = useSession();
  const navigate = useNavigate();
  const finish = useFinishOnboarding();
  const [isInstalled] = useState(isRunningInstalled);
  const isRequired = settings.isInstallRequiredForTutors && canTutor(viewer.roles);

  function done(isSkippingInstall: boolean) {
    finish.mutate(isSkippingInstall, {
      onSuccess: () => void navigate({ to: "/accueil", replace: true }),
    });
  }

  if (isInstalled) {
    return (
      <CardPanel className="flex flex-col gap-4">
        <p>L’app est installée sur ce téléphone. Activez les notifications pour ne rien rater.</p>
        <EnablePushButton />
        <Button disabled={finish.isPending} onClick={() => done(false)} size="lg">
          {finish.isPending && <Spinner aria-hidden="true" />}
          Commencer
        </Button>
      </CardPanel>
    );
  }

  return (
    <CardPanel className="flex flex-col gap-4">
      <InstallOffer />
      <p className="text-muted-foreground text-sm">
        Ouvrez ensuite l’app depuis l’écran d’accueil : elle demande de vous reconnecter avec un
        code envoyé par e-mail.
      </p>
      <Button disabled={finish.isPending} onClick={() => done(false)} size="lg">
        {finish.isPending && <Spinner aria-hidden="true" />}
        C’est installé
      </Button>
      {isRequired ? (
        <p className="text-center text-muted-foreground text-sm">
          L’équipe demande aux tuteurs d’installer l’app pour recevoir les demandes.
        </p>
      ) : (
        <Button disabled={finish.isPending} onClick={() => done(true)} variant="ghost">
          Plus tard
        </Button>
      )}
    </CardPanel>
  );
}
