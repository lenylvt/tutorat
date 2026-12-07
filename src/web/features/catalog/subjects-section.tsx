import { PencilIcon } from "lucide-react";

import { TRACK_LABELS } from "@/shared/levels";
import { cn } from "@/web/lib/cn";
import { Section } from "@/web/lib/screen/section";
import { SortableList } from "@/web/lib/controls/sortable-list";
import { DeleteButton } from "@/web/lib/controls/delete-button";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { ActiveSwitch } from "./active-switch";
import { useSubjectMutations } from "./catalog-mutations";
import type { Catalog } from "./catalog-queries";
import { SubjectDialog } from "./subject-dialog";

type Subject = Catalog["subjects"][number];

type SubjectsSectionProps = {
  subjects: Array<Subject>;
  chapters: Catalog["chapters"];
  canEdit: boolean;
  /** Opens the subject's chapters. */
  onOpen: (id: string) => void;
};

function plural(count: number, word: string) {
  return `${count} ${word}${count > 1 ? "s" : ""}`;
}

/** Every subject, in the order students see them, with what it holds. */
export function SubjectsSection({ subjects, chapters, canEdit, onOpen }: SubjectsSectionProps) {
  const { update, order, remove } = useSubjectMutations();

  function row(subject: Subject) {
    const own = chapters.filter((chapter) => chapter.subjectId === subject.id);
    const requests = own.reduce((total, chapter) => total + chapter.requestCount, 0);

    return (
      <div className="flex items-center gap-2">
        <button
          className={cn(
            "flex min-h-11 min-w-0 flex-1 flex-col items-start justify-center rounded-md px-2 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring",
            !subject.active && "text-muted-foreground",
          )}
          onClick={() => onOpen(subject.id)}
          type="button"
        >
          <span className="flex max-w-full items-center gap-1.5">
            <span className={cn("truncate", subject.active && "font-medium")}>{subject.name}</span>
            {subject.track && <Badge variant="outline">{TRACK_LABELS[subject.track]}</Badge>}
            {subject.isOrientation && <Badge variant="outline">Orientation</Badge>}
          </span>
          <span className="text-muted-foreground text-sm tabular-nums">
            {plural(own.length, "chapitre")} · {plural(requests, "demande")}
          </span>
        </button>
        {!subject.active && <Badge variant="secondary">Masquée</Badge>}
        {canEdit && (
          <SubjectDialog
            initial={{
              name: subject.name,
              track: subject.track,
              isOrientation: subject.isOrientation,
              active: subject.active,
            }}
            deleteAction={
              <DeleteButton
                className="sm:mr-auto"
                consequence="Ses chapitres sont supprimés avec elle. Si des séances, demandes ou groupes l’utilisent, la suppression est refusée : masquez-la plutôt."
                label="Supprimer la matière"
                onConfirm={() => remove.mutate(subject.id)}
                question={`Supprimer ${subject.name} ?`}
              />
            }
            onSave={(draft) => update.mutate({ id: subject.id, ...draft })}
            submitLabel="Enregistrer"
            title={`Modifier ${subject.name}`}
            trigger={<Button aria-label={`Modifier ${subject.name}`} size="icon" variant="ghost" />}
            triggerLabel={<PencilIcon aria-hidden="true" />}
          />
        )}
        <ActiveSwitch
          isActive={subject.active}
          isDisabled={!canEdit}
          label={subject.name}
          onChange={(active) =>
            update.mutate({
              id: subject.id,
              name: subject.name,
              track: subject.track,
              isOrientation: subject.isOrientation,
              active,
            })
          }
        />
      </div>
    );
  }

  return (
    <Section
      description={
        canEdit
          ? "Glissez la poignée pour changer l’ordre affiché aux élèves. Touchez une matière pour voir ses chapitres."
          : "Touchez une matière pour voir ses chapitres."
      }
      isFlush
      title={plural(subjects.length, "matière")}
    >
      {subjects.length === 0 && (
        <p className="px-4 py-3 text-muted-foreground">
          Ajoutez la première matière pour commencer le programme.
        </p>
      )}
      {canEdit ? (
        <SortableList
          itemId={(subject) => subject.id}
          itemLabel={(subject) => subject.name}
          items={subjects}
          onReorder={(ids) => order.mutate(ids)}
          renderItem={row}
        />
      ) : (
        subjects.map((subject) => (
          <div className="px-2 py-1.5" key={subject.id}>
            {row(subject)}
          </div>
        ))
      )}
    </Section>
  );
}
