import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { canTutor } from "@/shared/roles";
import { sessionQuery, useSession, useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError, toastSuccess } from "@/web/lib/toast-error";

/** Whether this pupil may still become a tutor: terminales always, premières once allowed. */
export function useCanBecomeTutor() {
  const viewer = useViewer();
  const { features } = useSession();

  return (
    !canTutor(viewer.roles) &&
    viewer.suspension === null &&
    viewer.classId !== null &&
    (viewer.level === "tle" || (viewer.level === "1re" && features.firstYearTutors))
  );
}

/**
 * Adds the tutor role, then opens the chapters page: a tutor without chapters receives nothing.
 * Not optimistic: whether the team must validate the profile first is the server's answer.
 */
export function useBecomeTutor() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const become = useMutation({
    mutationFn: async () => call(api.api.me["become-tutor"].$post()),
    onSuccess: async ({ tutorStatus }) => {
      await queryClient.invalidateQueries(sessionQuery);

      toastSuccess(
        "Vous êtes tuteur",
        tutorStatus === "pending"
          ? "Choisissez vos chapitres et vos dispos ; l’équipe validera ensuite votre profil."
          : "Choisissez vos chapitres et vos dispos pour recevoir des demandes.",
      );

      await navigate({ to: "/matieres" });
    },
    onError: (error) => toastError(error, () => become.mutate()),
  });

  return become;
}
