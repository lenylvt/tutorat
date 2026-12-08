import { EyeIcon, HandHelpingIcon, ShieldCheckIcon } from "@/web/lib/icons";

import { Button } from "@/web/lib/ui/button";
import { CardPanel } from "@/web/lib/ui/card";
import { Spinner } from "@/web/lib/ui/spinner";

import { useAcceptInfo } from "./onboarding-mutations";

const POINTS = [
  {
    icon: HandHelpingIcon,
    text: "Des terminales aident des secondes et des premières, sur un chapitre précis, au lycée.",
  },
  {
    icon: EyeIcon,
    text: "Les échanges (messages, fichiers, séances) sont visibles par l’équipe du projet et le staff.",
  },
  { icon: ShieldCheckIcon, text: "Aucune note, aucun appel : vous pouvez annuler à tout moment." },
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
