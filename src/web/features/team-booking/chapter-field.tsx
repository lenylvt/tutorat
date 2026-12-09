import { LEVEL_LABELS } from "@/shared/levels";
import { useSchool } from "@/web/features/session";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { Field, FieldLabel } from "@/web/lib/ui/field";

type ChapterFieldProps = {
  value: string | null;
  onChange: (chapterId: string) => void;
};

/** Any active chapter of the programmes, found by subject, level or title. */
export function ChapterField({ value, onChange }: ChapterFieldProps) {
  const school = useSchool();

  const options = school.chapters
    .filter((chapter) => chapter.active || chapter.id === value)
    .map((chapter) => {
      const subject = school.subjects.find((candidate) => candidate.id === chapter.subjectId);

      return {
        value: chapter.id,
        label: chapter.title,
        hint: `${subject?.name ?? "Matière"} · ${LEVEL_LABELS[chapter.level]}`,
      };
    });

  return (
    <Field>
      <FieldLabel>Chapitre</FieldLabel>
      <ChoiceCombobox
        ariaLabel="Chapitre"
        onChange={onChange}
        options={options}
        placeholder="Choisir un chapitre"
        value={value}
      />
    </Field>
  );
}
