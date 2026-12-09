import { EyeIcon, HandHelpingIcon } from "@/web/lib/icons";

import { Button } from "@/web/lib/ui/button";
import { CardPanel } from "@/web/lib/ui/card";
import { Spinner } from "@/web/lib/ui/spinner";

import { useAcceptInfo } from "./onboarding-mutations";

const POINTS = [
  {
    icon: HandHelpingIcon,
    text: "Des élèves plus avancés aident les autres sur un chapitre précis. Vous demandez, un tuteur accepte, et la séance a lieu au lycée, sur une heure de l’emploi du temps.",
  },
  {
    icon: EyeIcon,
    text: "Vos messages, fichiers et séances peuvent être lus par l’équipe du projet et le staff.",
  },
];

export function InfoStep({ onDone }: { onDone: () => void }) {
  const accept = useAcceptInfo();

  return (
    <CardPanel className="flex flex-col gap-5">
      <ul className="flex flex-col gap-4">
        {POINTS.map(({ icon: Icon, text }) => (
          <li className="flex gap-3" key={text}>
            <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
      <Button
        disabled={accept.isPending}
        onClick={() => accept.mutate(undefined, { onSuccess: onDone })}
        size="lg"
      >
        {accept.isPending && <Spinner aria-hidden="true" />}
        J’ai compris, continuer
      </Button>
    </CardPanel>
  );
}
