import { PencilIcon, PlusIcon } from "lucide-react";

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
  selectedId: string | undefined;
  canEdit: boolean;
  onSelect: (id: string) => void;
};

export function SubjectsSection({ subjects, selectedId, canEdit, onSelect }: SubjectsSectionProps) {
  const { create, update, order, remove } = useSubjectMutations();

  function row(subject: Subject) {
    const isSelected = subject.id === selectedId;

    return (
      <div className="flex items-center gap-2">
        <button
          aria-current={isSelected ? "true" : undefined}
          className={cn(
            "flex min-h-11 min-w-0 flex-1 flex-col items-start justify-center rounded-md px-2 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring",
            isSelected && "bg-accent font-medium",
            !subject.active && "text-muted-foreground",
          )}
          onClick={() => onSelect(subject.id)}
          type="button"
        >
          <span className="truncate">{subject.name}</span>
          <span className="flex gap-1">
            {subject.track && <Badge variant="outline">{TRACK_LABELS[subject.track]}</Badge>}
            {subject.isOrientation && <Badge variant="outline">Orientation</Badge>}
          </span>
        </button>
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
      action={
        canEdit && (
          <SubjectDialog
            onSave={(draft) => create.mutate(draft)}
            submitLabel="Ajouter la matière"
            title="Nouvelle matière"
            trigger={<Button size="sm" variant="outline" />}
            triggerLabel={
              <>
                <PlusIcon aria-hidden="true" />
                Ajouter
              </>
            }
          />
        )
      }
      description={
        canEdit
          ? "Glissez la poignée pour changer l’ordre affiché aux élèves."
          : "Seuls le staff et l’admin modifient les programmes."
      }
      isFlush
      title="Matières"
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
