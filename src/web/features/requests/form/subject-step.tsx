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
 * The "Sur quel chapitre ?" step: subject, then its chapter, then a tutor if wanted. Subjects and
 * a subject's chapters are short lists, so plain menus; only the tutor list, which can be long, has a search.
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
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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
        <Field invalid={error !== null}>
          <FieldLabel>Chapitre</FieldLabel>
          <ChoiceSelect
            ariaLabel="Chapitre"
            isDisabled={subjectId === null}
            onChange={onChapterChange}
            options={chapters
              .filter((chapter) => chapter.subjectId === subjectId)
              .map((chapter) => ({ value: chapter.id, label: chapter.title }))}
            placeholder={
              subjectId === null ? "Choisissez d’abord une matière" : "Choisir un chapitre"
            }
            value={chapterId === "" ? null : chapterId}
          />
          {error && <FieldError match>{error}</FieldError>}
        </Field>
      </div>
      <TutorField chapterId={chapterId} onChange={onTutorChange} value={tutorId} />
    </div>
  );
}
