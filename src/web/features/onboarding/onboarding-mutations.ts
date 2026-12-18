import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { z } from "zod";

import type { schoolProfileSchema, teacherProfileSchema } from "@/shared/me";
import { sessionQuery } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError } from "@/web/lib/toast-error";

export type SchoolProfile = z.infer<typeof schoolProfileSchema>;

function useSessionMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onError: (error) => toastError(error),
    // The session decides which step comes next, so it is always re-read from the server.
    onSuccess: async () => queryClient.invalidateQueries(sessionQuery, { throwOnError: true }),
  });
}

export function useAcceptInfo() {
  return useSessionMutation(async () => call(api.api.me["accept-info"].$post()));
}

export function useSaveSchoolProfile() {
  return useSessionMutation(async (profile: SchoolProfile) =>
    call(api.api.me["school-profile"].$put({ json: profile })),
  );
}

export function useSaveTeacherProfile() {
  return useSessionMutation(async (profile: z.infer<typeof teacherProfileSchema>) =>
    call(api.api.me["teacher-profile"].$put({ json: profile })),
  );
}

export function useSaveMaxStudents() {
  return useSessionMutation(
    async (profile: { name: string; classId: string; maxStudents: number }) =>
      call(api.api.me.profile.$patch({ json: profile })),
  );
}

export function useFinishOnboarding() {
  return useSessionMutation(async (isSkippingInstall: boolean) => {
    if (isSkippingInstall) {
      await call(api.api.me["skip-install"].$post());
    }

    return call(api.api.me["complete-onboarding"].$post());
  });
}
