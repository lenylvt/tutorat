import { useViewer } from "@/web/features/session";
import {
  EyeIcon,
  HandHelpingIcon,
  MessageCircleQuestionIcon,
  PresentationIcon,
} from "@/web/lib/icons";

import { useAcceptInfo } from "./onboarding-mutations";
import { StepForm } from "./step-form";
import type { OnboardingStepProps } from "./step-form";

const POINTS = [
  {
    icon: HandHelpingIcon,
    text: "Des élèves aident d’autres élèves, chapitre par chapitre. Vous demandez de l’aide, un tuteur accepte, et vous vous retrouvez au lycée sur une heure de l’emploi du temps.",
  },
  {
    icon: MessageCircleQuestionIcon,
    text: "Pour un point précis, posez plutôt une question par chat : le premier tuteur disponible vous répond.",
  },
  {
    icon: PresentationIcon,
    text: "Des séances Open Hours peuvent aussi avoir lieu : si l’une vous concerne, vous êtes prévenu et vous vous y inscrivez vous-même.",
  },
  {
    icon: EyeIcon,
    text: "L’équipe du tutorat et le staff du lycée peuvent lire vos messages, vos fichiers et vos séances.",
  },
];

/** What the tutoring is and who can read what; Continue records that the person read it. */
export function InfoStep({ onDone }: OnboardingStepProps) {
  const viewer = useViewer();
  const accept = useAcceptInfo();

  return (
    <StepForm
      onSubmit={() =>
        viewer.infoAcceptedAt ? onDone() : accept.mutate(undefined, { onSuccess: onDone })
      }
    >
      <ul className="flex flex-col gap-4">
        {POINTS.map(({ icon: Icon, text }) => (
          <li className="flex gap-3" key={text}>
            <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </StepForm>
  );
}
