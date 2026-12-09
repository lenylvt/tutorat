import { useState } from "react";

import {
  CircleAlertIcon,
  GraduationCapIcon,
  HandHelpingIcon,
  ShieldCheckIcon,
} from "@/web/lib/icons";
import { Checkbox } from "@/web/lib/ui/checkbox";
import { Label } from "@/web/lib/ui/label";

import { StepForm } from "./step-form";
import type { OnboardingStepProps } from "./step-form";

const POINTS = [
  {
    icon: GraduationCapIcon,
    text: "Vous n’êtes pas prof. Vous aidez un autre élève avec ce que vous avez compris vous-même : réexpliquer autrement, montrer votre méthode, refaire un exercice ensemble.",
  },
  {
    icon: CircleAlertIcon,
    text: "N’affirmez jamais ce dont vous n’êtes pas sûr. Si vous ne savez pas, dites-le, cherchez ensemble ou renvoyez vers le prof : une erreur apprise est longue à désapprendre.",
  },
  {
    icon: HandHelpingIcon,
    text: "Restez sur les chapitres que vous maîtrisez, et laissez l’élève faire : il doit pouvoir refaire seul, pas seulement recopier.",
  },
  {
    icon: ShieldCheckIcon,
    text: "La mention Parcoursup récompense un tutorat sérieux et respectueux. Absences sans prévenir, retards répétés, manque de respect envers un élève ou l’équipe : l’équipe peut la retirer.",
  },
];

/**
 * What a student tutor commits to, in the look of the welcome step: helping is not teaching, and
 * the Parcoursup mention depends on it. Continue needs the box ticked.
 */
export function TutorCharterStep({ onDone }: OnboardingStepProps) {
  const [isCommitted, setCommitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <StepForm
      onSubmit={() => {
        if (isCommitted) {
          onDone();
        } else {
          setError("Cochez la case pour continuer.");
        }
      }}
    >
      <ul className="flex flex-col gap-4">
        {POINTS.map(({ icon: Icon, text }) => (
          <li className="flex gap-3" key={text}>
            <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <Label className="flex min-h-11 items-center gap-3 rounded-xl border p-4 font-medium">
          <Checkbox
            aria-invalid={error !== null}
            checked={isCommitted}
            onCheckedChange={(checked) => {
              setCommitted(checked);

              setError(null);
            }}
          />
          Je m’engage à respecter ces règles.
        </Label>
        {error && (
          <p className="text-destructive-foreground text-sm" role="alert">
            {error}
          </p>
        )}
      </div>
    </StepForm>
  );
}
