import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError } from "@/web/lib/toast-error";

import { groupQuery } from "./group-queries";

export function useRespondToGroup(groupId: string) {
  const queryClient = useQueryClient();
  const query = groupQuery(groupId);

  const respond = useMutation({
    mutationFn: async (isAccepted: boolean) =>
      call(api.api.groups[":id"].respond.$post({ param: { id: groupId }, json: { isAccepted } })),
    onMutate: async (isAccepted) => {
      await queryClient.cancelQueries(query);

      const previous = queryClient.getQueryData(query.queryKey);

      queryClient.setQueryData(query.queryKey, (group) =>
        group
          ? { ...group, myStatus: isAccepted ? ("accepted" as const) : ("declined" as const) }
          : group,
      );

      return { previous };
    },
    onError: (error, isAccepted, context) => {
      queryClient.setQueryData(query.queryKey, context?.previous);

      toastError(error, () => respond.mutate(isAccepted));
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ["groups"] });

      await queryClient.invalidateQueries({ queryKey: ["lessons"] });
    },
  });

  return respond;
}

export function useAddGroupFiles(groupId: string) {
  const queryClient = useQueryClient();

  const add = useMutation({
    mutationFn: async (fileIds: Array<string>) =>
      call(api.api.groups[":id"].files.$post({ param: { id: groupId }, json: { fileIds } })),
    onError: (error, fileIds) => toastError(error, () => add.mutate(fileIds)),
    onSettled: async () => queryClient.invalidateQueries(groupQuery(groupId)),
  });

  return add;
}

export function useArchiveGroup(groupId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => call(api.api.groups[":id"].archive.$post({ param: { id: groupId } })),
    onError: (error) => toastError(error),
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ["groups"] });

      await queryClient.invalidateQueries({ queryKey: ["lessons"] });
    },
  });
}
