import type { Level } from "@/shared/levels";
import { PersonCombobox } from "@/web/features/messages";
import { XIcon } from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";

export type GroupStudent = { id: string; name: string; level: Level | null };

type StudentsStepProps = {
  students: ReadonlyArray<GroupStudent>;
  onChange: (students: Array<GroupStudent>) => void;
};

/** The students to invite, found by name; each shows as a chip that can be taken back. */
export function StudentsStep({ students, onChange }: StudentsStepProps) {
  return (
    <div className="flex flex-col gap-3">
      <PersonCombobox
        label="Inviter un élève"
        onPick={(person) => {
          if (!students.some((student) => student.id === person.id)) {
            onChange([...students, { id: person.id, name: person.name, level: person.level }]);
          }
        }}
        role="student"
      />
      {students.length > 0 ? (
        <ul aria-label="Élèves invités" className="flex flex-wrap gap-2">
          {students.map((student) => (
            <li
              className="flex items-center gap-1 rounded-full border py-0.5 ps-3 pe-1"
              key={student.id}
            >
              {student.name}
              <Button
                aria-label={`Retirer ${student.name}`}
                onClick={() =>
                  onChange(students.filter((candidate) => candidate.id !== student.id))
                }
                size="icon-xs"
                variant="ghost"
              >
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">
          Aucun élève pour l’instant : le groupe peut commencer sans, vous les inviterez ensuite.
        </p>
      )}
    </div>
  );
}
