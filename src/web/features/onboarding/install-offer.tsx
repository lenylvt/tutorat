import { DownloadIcon } from "@/web/lib/icons";
import { useState } from "react";

import { Button } from "@/web/lib/ui/button";

import { InstallGuide } from "./install-guide";
import { useInstallPrompt } from "./install-prompt";

/** The browser's one-tap install where it offers one (Chrome, Edge), the step-by-step guide elsewhere. */
export function InstallOffer() {
  const [isAccepted, setIsAccepted] = useState(false);
  const installPrompt = useInstallPrompt();

  if (installPrompt.canInstall) {
    return (
      <Button
        onClick={() => void installPrompt.install().then(setIsAccepted)}
        size="lg"
        variant="outline"
      >
        <DownloadIcon aria-hidden="true" />
        Installer l’app
      </Button>
    );
  }

  return isAccepted ? <p>L’app s’installe sur l’écran d’accueil.</p> : <InstallGuide />;
}
