import { ShieldAlertIcon } from "lucide-react";

import { useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { EmptyState } from "@/web/lib/screen/status-views";

import { RequestForm } from "./request-form";

export function AskHelpPage() {
  const viewer = useViewer();

  return (
    <Page
      description="Une séance au lycée, ou une question rapide par chat."
      title="Demander de l’aide"
    >
      {viewer.suspension ? (
        <EmptyState
          description={viewer.suspension.messageToUser}
          icon={ShieldAlertIcon}
          title="Demandes indisponibles"
        />
      ) : (
        <RequestForm />
      )}
    </Page>
  );
}
