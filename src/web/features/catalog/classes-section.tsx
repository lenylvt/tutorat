import { Link } from "@tanstack/react-router";
import { PencilIcon } from "@/web/lib/icons";

import { TRACK_LABELS } from "@/shared/levels";
import type { School } from "@/web/features/session";
import { cn } from "@/web/lib/cn";
import { formatCountOf } from "@/web/lib/format";
import { DeleteButton } from "@/web/lib/controls/delete-button";
import { SortableList } from "@/web/lib/controls/sortable-list";
import { Section } from "@/web/lib/screen/section";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { ActiveSwitch } from "./active-switch";
import { ClassDialog } from "./class-dialog";
import { useClassMutations } from "./school-mutations";

type SchoolClass = School["classes"][number];

type ClassesSectionProps = {
  classes: Array<SchoolClass>;
  studentCounts: ReadonlyMap<string, number> | undefined;
  canEdit: boolean;
  /** Off while a search is on: dragging a filtered list would reorder classes out of sight. */
  canReorder: boolean;
  emptyMessage: string;
};

/** The classes of one level: name, voie and pupils, edited and reordered in place. */
export function ClassesSection({
  classes,
  studentCounts,
  canEdit,
  canReorder,
  emptyMessage,
}: ClassesSectionProps) {
  const { update, order, remove } = useClassMutations();

  function row(schoolClass: SchoolClass) {
    const draft = {
      name: schoolClass.name,
      code: schoolClass.code,
      level: schoolClass.level,
      track: schoolClass.track,
      active: schoolClass.active,
    };

    const students = studentCounts && (studentCounts.get(schoolClass.id) ?? 0);
    // "Tous", not "Élèves": terminale pupils are usually tutors.
    const peopleSearch = { tab: "all", classId: schoolClass.id } as const;

    return (
      <div className="flex min-h-11 items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col px-2">
          <Link
            className={cn(
              "self-start underline-offset-4 hover:underline",
              schoolClass.active ? "font-medium" : "text-muted-foreground",
            )}
            search={peopleSearch}
            to="/equipe/personnes"
          >
            {schoolClass.name} <span className="text-muted-foreground">({schoolClass.code})</span>
          </Link>
          <span className="text-muted-foreground text-sm tabular-nums">
            {schoolClass.track && TRACK_LABELS[schoolClass.track]}
            {schoolClass.track && students !== undefined && " · "}
            {students !== undefined && (
              <Link
                className="underline-offset-4 hover:underline"
                search={peopleSearch}
                to="/equipe/personnes"
              >
                {formatCountOf(students, "élève")}
              </Link>
            )}
          </span>
        </div>
        {!schoolClass.active && <Badge variant="secondary">Masquée</Badge>}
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
      description={
        canReorder && canEdit
          ? "Glissez la poignée pour changer l’ordre proposé aux élèves. Une classe masquée n’est plus proposée."
          : "Une classe masquée n’est plus proposée aux élèves."
      }
      isFlush
      title={formatCountOf(classes.length, "classe")}
    >
      {classes.length === 0 && <p className="px-4 py-3 text-muted-foreground">{emptyMessage}</p>}
      {canEdit && canReorder ? (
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
