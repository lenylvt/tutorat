import { LEVEL_LABELS } from "@/shared/levels";
import { ROLE_LABELS } from "@/shared/roles";
import { InstallGuide } from "@/web/features/onboarding";
import { useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { Badge } from "@/web/lib/ui/badge";

import { NotificationSettings } from "./notification-settings";
import { ProfileForm } from "./profile-form";

export function ProfilePage() {
  const viewer = useViewer();

  return (
    <Page title="Profil">
      <Section
        description={`${viewer.identifiant}@monlycee.net${viewer.level ? ` · ${LEVEL_LABELS[viewer.level]}` : ""}`}
        title="Mon profil"
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            {viewer.roles.map((role) => (
              <Badge key={role} variant="secondary">
                {ROLE_LABELS[role]}
              </Badge>
            ))}
            {viewer.tutorStatus === "pending" && (
              <Badge variant="info">Tuteur en vérification</Badge>
            )}
          </div>
          <ProfileForm />
        </div>
      </Section>
      <NotificationSettings />
      <Section title="Installer l’app">
        <InstallGuide />
      </Section>
    </Page>
  );
}
