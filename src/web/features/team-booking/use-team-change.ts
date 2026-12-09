import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { QueryKey } from "@tanstack/react-query";

import { toastError } from "@/web/lib/toast-error";

/**
 * A team change whose result is the server's (clashes, notifications, a new lesson): the button
 * shows progress, and the given queries plus the team's lists are read again once it is done.
 */
export function useTeamChange<Input, Output>(
  invalidate: ReadonlyArray<QueryKey>,
  mutationFn: (input: Input) => Promise<Output>,
  onSuccess?: (output: Output, input: Input) => void,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (output, input) => onSuccess?.(output, input),
    onError: (failure) => toastError(failure),
    onSettled: async () => {
      await Promise.all(
        [...invalidate, ["team"]].map(async (queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
}
