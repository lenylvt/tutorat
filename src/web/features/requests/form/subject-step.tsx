import { ChapterToggles } from "@/web/lib/controls/chapter-toggles";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { Field, FieldError, FieldLabel } from "@/web/lib/ui/field";

import { TutorField } from "./tutor-field";

type SubjectStepProps = {
  subjects: ReadonlyArray<{ value: string; label: string }>;
  /** The chapters open to the student, all subjects mixed. */
  chapters: ReadonlyArray<{ id: string; subjectId: string; title: string }>;
  subjectId: string | null;
  chapterId: string;
  tutorId: string | null;
  error: string | null;
  onSubjectChange: (subjectId: string) => void;
  onChapterChange: (chapterId: string) => void;
  onTutorChange: (tutorId: string | null) => void;
};

/**
 * The "Sur quel chapitre ?" step: subject in a plain menu, then its chapter in the app's chapter
 * selector, then a tutor if wanted; only the tutor list, which can be long, has a search.
 */
export function SubjectStep({
  subjects,
  chapters,
  subjectId,
  chapterId,
  tutorId,
  error,
  onSubjectChange,
  onChapterChange,
  onTutorChange,
}: SubjectStepProps) {
  const subject = subjects.find((candidate) => candidate.value === subjectId);

  return (
    <div className="flex flex-col gap-5">
      <Field>
        <FieldLabel>Matière</FieldLabel>
        <ChoiceSelect
          ariaLabel="Matière"
          onChange={onSubjectChange}
          options={subjects}
          placeholder="Choisir une matière"
          value={subjectId}
        />
      </Field>
      {subject && (
        <Field invalid={error !== null}>
          <FieldLabel>Chapitre</FieldLabel>
          <ChapterToggles
            isSingle
            onChange={(chapterIds) => onChapterChange(chapterIds[0] ?? "")}
            rows={[
              {
                key: subject.value,
                title: subject.label,
                chapters: chapters.filter((chapter) => chapter.subjectId === subject.value),
              },
            ]}
            selected={chapterId === "" ? [] : [chapterId]}
          />
          {error && <FieldError match>{error}</FieldError>}
        </Field>
      )}
      <TutorField chapterId={chapterId} onChange={onTutorChange} value={tutorId} />
    </div>
  );
}
