import { useQuery } from "@tanstack/react-query";

import { useSession } from "@/web/features/session";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { Field, FieldDescription, FieldLabel } from "@/web/lib/ui/field";

import { chapterTutorsQuery } from "../request-queries";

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
            hint: tutor.hasMet ? "Déjà vu en séance" : undefined,
          })),
        ]}
        placeholder="N’importe quel tuteur"
        value={value ?? ANY_TUTOR}
      />
      <FieldDescription>
        {value === null
          ? "Tous les tuteurs libres reçoivent la demande."
          : `Ce tuteur a la demande pour lui seul pendant ${settings.exclusivityHours} h, puis elle part à tous.`}
      </FieldDescription>
    </Field>
  );
}
