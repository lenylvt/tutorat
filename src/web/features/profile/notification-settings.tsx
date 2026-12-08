import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { notificationPreferencesSchema } from "@/shared/me";
import {
  EVENT_LABELS,
  NOTIFICATION_EVENTS,
  isEmailOnByDefault,
} from "@/shared/notification-events";
import type { NotificationEvent } from "@/shared/notification-events";
import { canTutor, isTeam } from "@/shared/roles";
import type { Role } from "@/shared/roles";
import { EnablePushButton } from "@/web/features/push";
import { useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { toastError } from "@/web/lib/toast-error";
import { Switch } from "@/web/lib/ui/switch";

const preferencesQuery = {
  queryKey: ["me", "notification-preferences"],
  queryFn: async () =>
    notificationPreferencesSchema.parse(await call(api.api.me["notification-preferences"].$get())),
};

type Preference = { event: NotificationEvent; isPushEnabled: boolean; isEmailEnabled: boolean };

function eventsFor(roles: ReadonlyArray<Role>) {
  return NOTIFICATION_EVENTS.filter((event) => {
    if (event === "request_new") {
      return canTutor(roles);
    }

    // What only a student receives: their requests, their lessons' notes, Open Hours.
    if (
      event === "open_hour" ||
      event === "lesson_content" ||
      event === "request_accepted" ||
      event === "request_waiting"
    ) {
      return roles.includes("student");
    }

    return event !== "team_alert" || isTeam(roles);
  });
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
        isEmailEnabled: isEmailOnByDefault(event),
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
      hint="Par e-mail : à l’adresse avec laquelle vous vous connectez."
      title="Notifications"
    >
      <div className="flex flex-col gap-4">
        <EnablePushButton />
        {saved.isPending && <LoadingRows count={4} />}
        {/* Without the saved choices the switches would show the defaults, and one change would
            save them over every event. */}
        {saved.isError && <ErrorState error={saved.error} onRetry={() => void saved.refetch()} />}
        {saved.isSuccess && (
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
