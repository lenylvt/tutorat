import { useQuery } from "@tanstack/react-query";
import { RepeatIcon } from "@/web/lib/icons";

import { useSession } from "@/web/features/session";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { formatShortDay } from "@/web/lib/format";
import { Button } from "@/web/lib/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/web/lib/ui/field";

import { chapterTutorsQuery } from "../request-queries";
import { TutorProfile } from "./tutor-profile";

const ANY_TUTOR = "any";

type TutorFieldProps = {
  chapterId: string;
  value: string | null;
  onChange: (tutorId: string | null) => void;
};

/** Optional: a tutor by name, who has the request alone for a while. Hidden when none can help. */
export function TutorField({ chapterId, value, onChange }: TutorFieldProps) {
  const { settings } = useSession();
  const tutors = useQuery(chapterTutorsQuery(chapterId));

  if (chapterId === "" || !tutors.data || tutors.data.length === 0) {
    return null;
  }

  // Sorted by last help on this chapter first: the head of the list is the one to suggest.
  const helper = tutors.data[0]?.helpedOn ? tutors.data[0] : null;
  const chosen = tutors.data.find((tutor) => tutor.id === value);

  return (
    <Field>
      <FieldLabel>Tuteur (facultatif)</FieldLabel>
      <ChoiceCombobox
        ariaLabel="Tuteur"
        onChange={(next) => onChange(next === ANY_TUTOR ? null : next)}
        options={[
          { value: ANY_TUTOR, label: "N’importe quel tuteur" },
          ...tutors.data.map((tutor) => ({
            value: tutor.id,
            label: tutor.name,
            hint: tutor.helpedOn
              ? "Vous a aidé sur ce chapitre"
              : tutor.hasMet
                ? "Déjà vu en séance"
                : undefined,
          })),
        ]}
        placeholder="N’importe quel tuteur"
        value={value ?? ANY_TUTOR}
      />
      {chosen && <TutorProfile tutor={chosen} />}
      {helper?.helpedOn && value === null && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Button onClick={() => onChange(helper.id)} size="sm" variant="outline">
            <RepeatIcon aria-hidden="true" />
            Revoir {helper.name}
          </Button>
          <span className="text-muted-foreground text-sm">
            Vous a aidé sur ce chapitre le {formatShortDay(helper.helpedOn)}.
          </span>
        </div>
      )}
      <FieldDescription>
        {value === null
          ? "Tous les tuteurs libres reçoivent la demande."
          : `La demande lui est réservée pendant ${settings.exclusivityHours} h, puis elle part à tous les tuteurs.`}
      </FieldDescription>
    </Field>
  );
}
