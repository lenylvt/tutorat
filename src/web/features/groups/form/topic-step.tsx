import { LEVEL_LABELS } from "@/shared/levels";
import { useSchool } from "@/web/features/session";
import { ChapterToggles } from "@/web/lib/controls/chapter-toggles";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/web/lib/ui/field";

type TopicStepProps = {
  /** The levels the group can cover: the students', or every level the tutor helps. */
  levels: ReadonlyArray<"2nde" | "1re" | "tle">;
  subjectId: string;
  chapterIds: ReadonlyArray<string>;
  error: string | null;
  onSubjectChange: (subjectId: string) => void;
  onChaptersChange: (chapterIds: Array<string>) => void;
};

/** The subject, then its chapters one row per level; only subjects with a chapter there are offered. */
export function TopicStep({
  levels,
  subjectId,
  chapterIds,
  error,
  onSubjectChange,
  onChaptersChange,
}: TopicStepProps) {
  const school = useSchool();

  const chaptersOf = (id: string) =>
    school.chapters.filter(
      (chapter) =>
        chapter.subjectId === id &&
        chapter.active &&
        levels.some((level) => level === chapter.level),
    );

  return (
    <div className="flex flex-col gap-5">
      <Field invalid={error !== null}>
        <FieldLabel>Matière</FieldLabel>
        <ChoiceSelect
          ariaLabel="Matière"
          onChange={onSubjectChange}
          options={school.subjects
            .filter((subject) => subject.active && chaptersOf(subject.id).length > 0)
            .map((subject) => ({ value: subject.id, label: subject.name }))}
          placeholder="Choisir une matière"
          value={subjectId === "" ? null : subjectId}
        />
        {error && <FieldError match>{error}</FieldError>}
      </Field>
      {subjectId !== "" && (
        <Field>
          <FieldLabel>Chapitres (facultatif)</FieldLabel>
          <ChapterToggles
            onChange={onChaptersChange}
            rows={levels.map((level) => ({
              key: level,
              title: LEVEL_LABELS[level],
              chapters: chaptersOf(subjectId).filter((chapter) => chapter.level === level),
            }))}
            selected={chapterIds}
          />
          <FieldDescription>
            Un seul chapitre donne son nom aux séances ; sans chapitre, le groupe couvre la matière.
          </FieldDescription>
        </Field>
      )}
    </div>
  );
}
