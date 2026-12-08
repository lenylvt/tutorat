import { ShieldAlertIcon } from "@/web/lib/icons";

import { useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { EmptyState } from "@/web/lib/screen/status-views";

import type { StepSlug } from "./ask-help-search";
import { RequestForm } from "./form/request-form";

type AskHelpPageProps = {
  step: StepSlug | undefined;
  onStepChange: (step: StepSlug) => void;
};

export function AskHelpPage({ step, onStepChange }: AskHelpPageProps) {
  const viewer = useViewer();

  return (
    <Page title="Demander de l’aide">
      {viewer.suspension ? (
        <EmptyState
          description={viewer.suspension.messageToUser}
          icon={ShieldAlertIcon}
          title="Demandes indisponibles"
        />
      ) : (
        <RequestForm onStepChange={onStepChange} step={step} />
      )}
    </Page>
  );
}
