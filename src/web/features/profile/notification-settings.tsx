import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRingIcon } from "lucide-react";
import { useState } from "react";

import { notificationPreferencesSchema } from "@/shared/me";
import { EVENT_LABELS, NOTIFICATION_EVENTS } from "@/shared/notification-events";
import type { NotificationEvent } from "@/shared/notification-events";
import { isTeam } from "@/shared/roles";
import type { Role } from "@/shared/roles";
import { useSession, useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call, errorMessage } from "@/web/lib/api-call";
import { Section } from "@/web/lib/screen/section";
import { LoadingRows } from "@/web/lib/screen/status-views";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Switch } from "@/web/lib/ui/switch";

import { isPushSupported, subscribeToPush } from "./push-subscription";

const preferencesQuery = {
  queryKey: ["me", "notification-preferences"],
  queryFn: async () =>
    notificationPreferencesSchema.parse(await call(api.api.me["notification-preferences"].$get())),
};

type Preference = { event: NotificationEvent; isPushEnabled: boolean; isEmailEnabled: boolean };

function eventsFor(roles: ReadonlyArray<Role>) {
  return NOTIFICATION_EVENTS.filter((event) => {
    if (event === "request_new") {
      return roles.includes("tutor");
    }

    return event !== "team_alert" || isTeam(roles);
  });
}

function PushButton() {
  const { vapidPublicKey } = useSession();

  const [permission, setPermission] = useState(() =>
    isPushSupported() ? Notification.permission : "unsupported",
  );

  const subscribe = useMutation({
    mutationFn: async () => subscribeToPush(vapidPublicKey),
    onSuccess: () => {
      setPermission("granted");

      toastSuccess("Notifications activées sur cet appareil");
    },
    onError: (error) => {
      setPermission(isPushSupported() ? Notification.permission : "unsupported");

      toastError(new Error(errorMessage(error)));
    },
  });

  if (permission === "unsupported") {
    return (
      <p className="text-muted-foreground text-sm">
        Installez l’app sur l’écran d’accueil pour recevoir les notifications sur ce téléphone.
      </p>
    );
  }

  return (
    <Button
      disabled={subscribe.isPending}
      onClick={() => subscribe.mutate()}
      variant={permission === "granted" ? "outline" : "default"}
    >
      <BellRingIcon aria-hidden="true" />
      {permission === "granted" ? "Réactiver sur cet appareil" : "Activer les notifications ici"}
    </Button>
  );
}

/** Per event: push on this app, and e-mail as a fallback. */
export function NotificationSettings() {
  const viewer = useViewer();
  const queryClient = useQueryClient();
  const saved = useQuery(preferencesQuery);

  const save = useMutation({
    mutationFn: async (preferences: Array<Preference>) =>
      call(api.api.me["notification-preferences"].$put({ json: preferences })),
    onMutate: async (preferences) => {
      await queryClient.cancelQueries(preferencesQuery);

      const previous = queryClient.getQueryData(preferencesQuery.queryKey);

      queryClient.setQueryData(preferencesQuery.queryKey, preferences);

      return { previous };
    },
    onError: (error, preferences, context) => {
      queryClient.setQueryData(preferencesQuery.queryKey, context?.previous);

      toastError(error, () => save.mutate(preferences));
    },
    onSettled: async () => queryClient.invalidateQueries(preferencesQuery),
  });

  const events = eventsFor(viewer.roles);

  const current: Array<Preference> = events.map(
    (event) =>
      saved.data?.find((preference) => preference.event === event) ?? {
        event,
        isPushEnabled: true,
        isEmailEnabled: true,
      },
  );

  function change(event: NotificationEvent, patch: Partial<Preference>) {
    save.mutate(
      current.map((preference) =>
        preference.event === event ? { ...preference, ...patch } : preference,
      ),
    );
  }

  return (
    <Section
      description="Par e-mail : votre adresse perso si vous l’avez donnée, sinon celle de monlycee.net."
      title="Notifications"
    >
      <div className="flex flex-col gap-4">
        <PushButton />
        {saved.isPending ? (
          <LoadingRows count={4} />
        ) : (
          <table className="w-full">
            <thead>
              <tr className="text-muted-foreground text-sm">
                <th className="py-2 text-left font-normal">Quand</th>
                <th className="w-16 py-2 font-normal">App</th>
                <th className="w-16 py-2 font-normal">E-mail</th>
              </tr>
            </thead>
            <tbody>
              {current.map((preference) => (
                <tr className="border-t" key={preference.event}>
                  <td className="py-2 pe-2">{EVENT_LABELS[preference.event]}</td>
                  <td className="py-2 text-center">
                    <Switch
                      aria-label={`${EVENT_LABELS[preference.event]} dans l’app`}
                      checked={preference.isPushEnabled}
                      onCheckedChange={(isPushEnabled) =>
                        change(preference.event, { isPushEnabled })
                      }
                    />
                  </td>
                  <td className="py-2 text-center">
                    <Switch
                      aria-label={`${EVENT_LABELS[preference.event]} par e-mail`}
                      checked={preference.isEmailEnabled}
                      onCheckedChange={(isEmailEnabled) =>
                        change(preference.event, { isEmailEnabled })
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Section>
  );
}
