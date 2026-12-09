import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { canTutor } from "@/shared/roles";
import { EnablePushButton } from "@/web/features/push";
import { useSession, useViewer } from "@/web/features/session";
import { Button } from "@/web/lib/ui/button";

import { isRunningInstalled } from "./install-platform";
import { InstallOffer } from "./install-offer";
import { useFinishOnboarding } from "./onboarding-mutations";
import { StepForm } from "./step-form";

/**
 * Last step: install the app, or turn notifications on once installed. Continue finishes the
 * first visit; tutors cannot put the install off when the staff made it required.
 */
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

  return (
    <StepForm onSubmit={() => done(false)}>
      {isInstalled ? (
        <>
          <p>L’app est installée sur ce téléphone. Activez les notifications pour ne rien rater.</p>
          <EnablePushButton />
        </>
      ) : (
        <>
          <InstallOffer />
          <p className="text-muted-foreground text-sm">
            Ouvrez ensuite l’app depuis l’écran d’accueil : elle demande de vous reconnecter avec un
            code envoyé par e-mail.
          </p>
          {isRequired ? (
            <p className="text-muted-foreground text-sm">
              L’équipe demande aux tuteurs d’installer l’app pour recevoir les demandes.
            </p>
          ) : (
            <Button
              className="self-start"
              disabled={finish.isPending}
              onClick={() => done(true)}
              type="button"
              variant="ghost"
            >
              Plus tard
            </Button>
          )}
        </>
      )}
    </StepForm>
  );
}
