import { PencilIcon, PlusIcon } from "lucide-react";

import { LEVEL_LABELS, TRACK_LABELS } from "@/shared/levels";
import { ChapterLink } from "@/web/features/links";
import { Section } from "@/web/lib/screen/section";
import { Segmented } from "@/web/lib/controls/segmented";
import { SortableList } from "@/web/lib/controls/sortable-list";
import { DeleteButton } from "@/web/lib/controls/delete-button";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { ActiveSwitch } from "./active-switch";
import { useChapterMutations } from "./catalog-mutations";
import type { Catalog } from "./catalog-queries";
import { ChapterDialog } from "./chapter-dialog";

type Chapter = Catalog["chapters"][number];

type ProgrammeLevel = "2nde" | "1re" | "tle";

const LEVEL_OPTIONS = (["2nde", "1re", "tle"] as const).map((level) => ({
  value: level,
  label: LEVEL_LABELS[level],
}));

type ChaptersSectionProps = {
  subject: Catalog["subjects"][number];
  chapters: Array<Chapter>;
  level: ProgrammeLevel;
  canEdit: boolean;
  onLevelChange: (level: ProgrammeLevel) => void;
};

function plural(count: number, word: string) {
  return `${count} ${word}${count > 1 ? "s" : ""}`;
}

/** The chapters of one subject at one level, in the order students see them. */
export function ChaptersSection({
  subject,
  chapters,
  level,
  canEdit,
  onLevelChange,
}: ChaptersSectionProps) {
  const { create, update, order, remove } = useChapterMutations();

  const shown = chapters.filter(
    (chapter) => chapter.subjectId === subject.id && chapter.level === level,
  );

  function row(chapter: Chapter) {
    const draft = {
      subjectId: chapter.subjectId,
      level: chapter.level,
      track: chapter.track,
      title: chapter.title,
      active: chapter.active,
    };

    return (
      <div className="flex min-h-11 items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 px-2">
          {chapter.id.startsWith("pending-") ? (
            <span>{chapter.title}</span>
          ) : (
            <ChapterLink id={chapter.id} title={chapter.title} />
          )}
          <span className="text-muted-foreground text-sm tabular-nums">
            {plural(chapter.tutorCount, "tuteur")} · {plural(chapter.requestCount, "demande")}
            {chapter.track && ` · ${TRACK_LABELS[chapter.track]}`}
          </span>
        </div>
        {!chapter.active && <Badge variant="secondary">Masqué</Badge>}
        {canEdit && (
          <ChapterDialog
            initial={draft}
            deleteAction={
              <DeleteButton
                className="sm:mr-auto"
                consequence="Les tuteurs qui l’avaient choisi ne le proposent plus. Si des séances ou des demandes l’utilisent, la suppression est refusée : masquez-le plutôt."
                label="Supprimer le chapitre"
                onConfirm={() => remove.mutate(chapter.id)}
                question={`Supprimer « ${chapter.title} » ?`}
              />
            }
            onSave={(next) => update.mutate({ id: chapter.id, ...next })}
            submitLabel="Enregistrer"
            title="Modifier le chapitre"
            trigger={
              <Button aria-label={`Modifier ${chapter.title}`} size="icon" variant="ghost" />
            }
            triggerLabel={<PencilIcon aria-hidden="true" />}
          />
        )}
        <ActiveSwitch
          isActive={chapter.active}
          isDisabled={!canEdit}
          label={chapter.title}
          onChange={(active) => update.mutate({ id: chapter.id, ...draft, active })}
        />
      </div>
    );
  }

  return (
    <Section
      action={
        canEdit && (
          <ChapterDialog
            initial={{
              subjectId: subject.id,
              level,
              track: subject.track,
              title: "",
              active: true,
            }}
            onSave={(draft) => create.mutate(draft)}
            submitLabel="Ajouter le chapitre"
            title={`Nouveau chapitre · ${subject.name}, ${LEVEL_LABELS[level]}`}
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
      description="Un chapitre masqué n’est plus proposé, mais garde ses séances passées."
      isFlush
      title={subject.name}
    >
      <div className="px-4 py-3">
        <Segmented label="Niveau" onChange={onLevelChange} options={LEVEL_OPTIONS} value={level} />
      </div>
      {shown.length === 0 && (
        <p className="px-4 py-3 text-muted-foreground">
          Aucun chapitre en {LEVEL_LABELS[level]}.{" "}
          {canEdit ? "Ajoutez-en un pour que les élèves puissent demander de l’aide." : ""}
        </p>
      )}
      {canEdit ? (
        <SortableList
          itemId={(chapter) => chapter.id}
          itemLabel={(chapter) => chapter.title}
          items={shown}
          onReorder={(ids) => order.mutate(ids)}
          renderItem={row}
        />
      ) : (
        shown.map((chapter) => (
          <div className="px-2 py-1.5" key={chapter.id}>
            {row(chapter)}
          </div>
        ))
      )}
    </Section>
  );
}
