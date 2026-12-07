import { useMutation } from "@tanstack/react-query";

import { canAdminister } from "@/shared/roles";
import { useSession } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/web/lib/ui/alert-dialog";
import { Button } from "@/web/lib/ui/button";

import { NumberSettingRow } from "./number-setting-row";
import { FEATURE_SWITCHES, NUMBER_SETTINGS, SWITCH_SETTINGS } from "./setting-labels";
import { SettingSwitchRow } from "./setting-switch-row";
import { useSessionConfig } from "./use-session-config";

function SignOutEveryone() {
  const signOut = useMutation({
    mutationFn: async () => call(api.api.team.people["sign-out-everyone"].$post()),
    onSuccess: () =>
      toastSuccess("Tout le monde est déconnecté", "Chacun se reconnectera avec un nouveau lien."),
    onError: (error) => toastError(error, () => signOut.mutate()),
  });

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive-outline" />}>
        Déconnecter tout le monde
      </AlertDialogTrigger>
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>Déconnecter tout le monde ?</AlertDialogTitle>
          <AlertDialogDescription>
            Toutes les sessions sauf la vôtre sont fermées. Chacun devra redemander un lien de
            connexion.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="ghost" />}>Annuler</AlertDialogClose>
          <AlertDialogClose
            onClick={() => signOut.mutate()}
            render={<Button variant="destructive" />}
          >
            Déconnecter tout le monde
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}

/** The rules and switches of the service, each saved as soon as it changes. */
export function SettingsPage() {
  const session = useSession();
  const { settings, features } = useSessionConfig();
  const isAdministrator = session.viewer !== null && canAdminister(session.viewer.roles);

  return (
    <Page
      description="Chaque changement est enregistré tout de suite et noté dans le journal."
      title="Réglages"
    >
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <Section isFlush title="Règles des demandes">
            {NUMBER_SETTINGS.map((setting) => (
              <NumberSettingRow
                description={setting.description}
                isDisabled={!isAdministrator}
                key={setting.key}
                label={setting.label}
                max={setting.max}
                onCommit={(value) => settings.mutate({ ...session.settings, [setting.key]: value })}
                unit={setting.unit}
                value={session.settings[setting.key]}
              />
            ))}
          </Section>
          <Section isFlush title="Accès et tuteurs">
            {SWITCH_SETTINGS.map((setting) => (
              <SettingSwitchRow
                description={setting.description}
                isDisabled={!isAdministrator}
                isOn={session.settings[setting.key]}
                key={setting.key}
                label={setting.label}
                onChange={(isOn) => settings.mutate({ ...session.settings, [setting.key]: isOn })}
              />
            ))}
          </Section>
        </div>
        <div className="flex flex-col gap-5">
          <Section
            description="Une fonction coupée disparaît des menus ; ses données restent."
            isFlush
            title="Fonctions"
          >
            {FEATURE_SWITCHES.map((feature) => (
              <SettingSwitchRow
                description={feature.description}
                isDisabled={!isAdministrator}
                isOn={session.features[feature.key]}
                key={feature.key}
                label={feature.label}
                onChange={(isOn) => features.mutate({ ...session.features, [feature.key]: isOn })}
              />
            ))}
          </Section>
          <Section
            description="Après une fuite de lien ou un changement d’équipe."
            title="Sessions"
          >
            <SignOutEveryone />
          </Section>
        </div>
      </div>
    </Page>
  );
}
