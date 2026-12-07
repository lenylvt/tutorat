import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

export const notificationsQuery = queryOptions({
  queryKey: ["notifications"],
  queryFn: async () => call(api.api.me.notifications.$get()),
  refetchInterval: 60_000,
});

/** Marks everything read as the drawer opens; the dot goes at once. */
export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => call(api.api.me.notifications["read-all"].$post()),
    onMutate: async () => {
      await queryClient.cancelQueries(notificationsQuery);

      const previous = queryClient.getQueryData(notificationsQuery.queryKey);

      queryClient.setQueryData(notificationsQuery.queryKey, (current) =>
        current?.map((notification) => ({
          ...notification,
          readAt: notification.readAt ?? new Date().toISOString(),
        })),
      );

      return { previous };
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(notificationsQuery.queryKey, context?.previous);
    },
    onSettled: async () => queryClient.invalidateQueries(notificationsQuery),
  });
}
