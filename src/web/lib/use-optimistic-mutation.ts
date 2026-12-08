import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { DataTag, QueryKey } from "@tanstack/react-query";

import { toastError } from "@/web/lib/toast-error";

type OptimisticOptions<Data, Input, Output> = {
  /** The cached query the change shows in at once. */
  queryKey: DataTag<QueryKey, Data, Error>;
  mutationFn: (input: Input) => Promise<Output>;
  apply: (current: Data, input: Input) => Data;
  /** Every query the server's answer may change, refreshed once it settles. */
  invalidate: ReadonlyArray<QueryKey>;
  /** What the server's answer adds to the guess, such as a summary to show. */
  onSuccess?: (output: Output) => void;
};

/** Writes the expected result into the cache, rolls back with a retry toast on failure, then refetches. */
export function useOptimisticMutation<Data, Input, Output>({
  queryKey,
  mutationFn,
  apply,
  invalidate,
  onSuccess,
}: OptimisticOptions<Data, Input, Output>) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn,
    onMutate: async (input: Input) => {
      await queryClient.cancelQueries({ queryKey });

      const previous = queryClient.getQueryData(queryKey);

      queryClient.setQueryData(queryKey, (current) =>
        current === undefined ? current : apply(current, input),
      );

      return { previous };
    },
    onSuccess: (output) => onSuccess?.(output),
    onError: (error, input, context) => {
      queryClient.setQueryData(queryKey, context?.previous);

      toastError(error, () => mutation.mutate(input));
    },
    onSettled: async () => {
      await Promise.all(
        invalidate.map(async (key) => queryClient.invalidateQueries({ queryKey: key })),
      );
    },
  });

  return mutation;
}
