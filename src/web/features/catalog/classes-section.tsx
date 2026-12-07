import { PencilIcon, PlusIcon } from "lucide-react";

import { LEVEL_LABELS, TRACK_LABELS } from "@/shared/levels";
import type { School } from "@/web/features/session";
import { Section } from "@/web/lib/screen/section";
import { SortableList } from "@/web/lib/controls/sortable-list";
import { DeleteButton } from "@/web/lib/controls/delete-button";
import { Button } from "@/web/lib/ui/button";

import { ActiveSwitch } from "./active-switch";
import { ClassDialog } from "./class-dialog";
import { useClassMutations } from "./school-mutations";

type SchoolClass = School["classes"][number];

export function ClassesSection({
  classes,
  canEdit,
}: {
  classes: Array<SchoolClass>;
  canEdit: boolean;
}) {
  const { create, update, order, remove } = useClassMutations();

  function row(schoolClass: SchoolClass) {
    const draft = {
      name: schoolClass.name,
      code: schoolClass.code,
      level: schoolClass.level,
      track: schoolClass.track,
      active: schoolClass.active,
    };

    return (
      <div className="flex min-h-11 items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col px-2">
          <span className={schoolClass.active ? "font-medium" : "text-muted-foreground"}>
            {schoolClass.name} <span className="text-muted-foreground">({schoolClass.code})</span>
          </span>
          <span className="text-muted-foreground text-sm">
            {LEVEL_LABELS[schoolClass.level]}
            {schoolClass.track && ` · ${TRACK_LABELS[schoolClass.track]}`}
          </span>
        </div>
        {canEdit && (
          <ClassDialog
            initial={draft}
            deleteAction={
              <DeleteButton
                className="sm:mr-auto"
                consequence="Ses élèves gardent leur compte mais n’ont plus de classe : ils en choisiront une dans leur profil."
                label="Supprimer la classe"
                onConfirm={() => remove.mutate(schoolClass.id)}
                question={`Supprimer ${schoolClass.name} ?`}
              />
            }
            onSave={(next) => update.mutate({ id: schoolClass.id, ...next })}
            submitLabel="Enregistrer"
            title={`Modifier ${schoolClass.name}`}
            trigger={
              <Button aria-label={`Modifier ${schoolClass.name}`} size="icon" variant="ghost" />
            }
            triggerLabel={<PencilIcon aria-hidden="true" />}
          />
        )}
        <ActiveSwitch
          isActive={schoolClass.active}
          isDisabled={!canEdit}
          label={schoolClass.name}
          onChange={(active) => update.mutate({ id: schoolClass.id, ...draft, active })}
        />
      </div>
    );
  }

  return (
    <Section
      action={
        canEdit && (
          <ClassDialog
            onSave={(draft) => create.mutate(draft)}
            submitLabel="Ajouter la classe"
            title="Nouvelle classe"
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
      description="Proposées aux élèves à l’inscription. Une classe masquée n’est plus proposée."
      isFlush
      title="Classes"
    >
      {classes.length === 0 && (
        <p className="px-4 py-3 text-muted-foreground">
          Ajoutez les classes du lycée pour que les élèves puissent s’inscrire.
        </p>
      )}
      {canEdit ? (
        <SortableList
          itemId={(schoolClass) => schoolClass.id}
          itemLabel={(schoolClass) => schoolClass.name}
          items={classes}
          onReorder={(ids) => order.mutate(ids)}
          renderItem={row}
        />
      ) : (
        classes.map((schoolClass) => (
          <div className="px-2 py-1.5" key={schoolClass.id}>
            {row(schoolClass)}
          </div>
        ))
      )}
    </Section>
  );
}
