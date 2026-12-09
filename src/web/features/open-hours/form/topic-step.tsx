import type { OpenHourAudience } from "@/shared/open-hours";
import { useSchool } from "@/web/features/session";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/web/lib/ui/field";

import { chapterFitsAudience } from "../chapter-fits-audience";
import { AudienceChapters } from "../audience-chapters";

type TopicStepProps = {
  subjectId: string;
  audience: OpenHourAudience;
  error: string | null;
  onSubjectChange: (subjectId: string) => void;
  onChaptersChange: (chapterIds: Array<string>) => void;
};

/**
 * The "Sur quoi ?" step: the subject, then the chapters it covers, if it covers some. Only
 * subjects and chapters the students chosen before study are offered.
 */
export function TopicStep({
  subjectId,
  audience,
  error,
  onSubjectChange,
  onChaptersChange,
}: TopicStepProps) {
  const school = useSchool();

  return (
    <div className="flex flex-col gap-5">
      <Field invalid={error !== null}>
        <FieldLabel>Matière</FieldLabel>
        <ChoiceSelect
          ariaLabel="Matière"
          onChange={onSubjectChange}
          options={school.subjects
            .filter(
              (subject) =>
                subject.active &&
                school.chapters.some(
                  (chapter) =>
                    chapter.subjectId === subject.id && chapterFitsAudience(chapter, audience),
                ),
            )
            .map((subject) => ({ value: subject.id, label: subject.name }))}
          placeholder="Choisir une matière"
          value={subjectId === "" ? null : subjectId}
        />
        {error && <FieldError match>{error}</FieldError>}
      </Field>
      {subjectId !== "" && (
        <Field>
          <FieldLabel>Chapitres (facultatif)</FieldLabel>
          <AudienceChapters audience={audience} onChange={onChaptersChange} subjectId={subjectId} />
          <FieldDescription>
            Sans chapitre choisi, la séance porte sur toute la matière.
          </FieldDescription>
        </Field>
      )}
    </div>
  );
}
