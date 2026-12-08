import { useState } from "react";

import { LEVEL_LABELS } from "@/shared/levels";
import { ROLE_LABELS, canTutor } from "@/shared/roles";
import { AgendaSection } from "@/web/features/agenda";
import { InstallOffer, isRunningInstalled } from "@/web/features/onboarding";
import {
  BecomeTutorButton,
  StopTutoringButton,
  useCanBecomeTutor,
} from "@/web/features/become-tutor";
import { useViewer } from "@/web/features/session";
import { TutoringSummary } from "@/web/features/tutor-record";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { Badge } from "@/web/lib/ui/badge";

import { NotificationSettings } from "./notification-settings";
import { ProfileForm } from "./profile-form";

export function ProfilePage() {
  const viewer = useViewer();
  const canBecomeTutor = useCanBecomeTutor();
  const [isInstalled] = useState(isRunningInstalled);

  return (
    <Page title="Profil">
      <Section
        description={`${viewer.email}${viewer.level ? ` · ${LEVEL_LABELS[viewer.level]}` : ""}`}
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
      {canBecomeTutor && (
        <Section
          hint="Aidez des élèves sur les chapitres que vous maîtrisez, aux heures où vous êtes libre."
          title="Devenir tuteur"
        >
          <BecomeTutorButton />
        </Section>
      )}
      {canTutor(viewer.roles) && <TutoringSummary />}
      {viewer.roles.includes("tutor") && (
        <Section
          description="Vous ne recevrez plus de demandes. Vos séances déjà prévues restent."
          title="Arrêter le tutorat"
        >
          <StopTutoringButton />
        </Section>
      )}
      <NotificationSettings />
      <AgendaSection />
      {!isInstalled && (
        <Section title="Installer l’app">
          <InstallOffer />
        </Section>
      )}
    </Page>
  );
}
