import { CalendarIcon, PencilIcon } from "lucide-react";

import { formatShortDay } from "@/web/lib/format";
import { DeleteButton } from "@/web/lib/controls/delete-button";
import { Section } from "@/web/lib/screen/section";
import { EmptyState } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import type { TeamCalendar } from "./calendar-queries";
import { useCalendarMutations } from "./calendar-queries";
import { YearDialog } from "./year-dialog";

/** The school years: one is current and runs the whole site, the others wait or are archived. */
export function YearsSection({
  years,
  canEdit,
}: {
  years: TeamCalendar["years"];
  canEdit: boolean;
}) {
  const { updateYear, deleteYear, makeCurrent } = useCalendarMutations();

  return (
    <Section
      description="L’année en cours fixe les dates où les élèves peuvent demander de l’aide."
      isFlush
      title={`${years.length} année${years.length > 1 ? "s" : ""}`}
    >
      {years.length === 0 && (
        <EmptyState
          description="Créez l’année en cours pour que les élèves puissent demander de l’aide."
          icon={CalendarIcon}
          title="Aucune année"
        />
      )}
      {years.map((year) => (
        <div className="flex min-h-11 items-center gap-2 px-4 py-2" key={year.id}>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-medium">{year.label}</span>
            <span className="text-muted-foreground text-sm tabular-nums">
              {formatShortDay(year.startsOn)} → {formatShortDay(year.endsOn)} · 1re semaine A le{" "}
              {formatShortDay(year.firstWeekAOn)}
            </span>
          </span>
          {year.archivedAt && <Badge variant="secondary">Archivée</Badge>}
          {year.isCurrent ? (
            <Badge variant="success">En cours</Badge>
          ) : (
            canEdit &&
            !year.archivedAt && (
              <Button onClick={() => makeCurrent.mutate(year.id)} size="sm" variant="ghost">
                Rendre courante
              </Button>
            )
          )}
          {canEdit && (
            <YearDialog
              initial={{
                label: year.label,
                startsOn: year.startsOn,
                endsOn: year.endsOn,
                firstWeekAOn: year.firstWeekAOn,
              }}
              deleteAction={
                // The current year runs the whole site: another becomes current first.
                !year.isCurrent && (
                  <DeleteButton
                    className="sm:mr-auto"
                    consequence="Ses vacances sont supprimées avec elle."
                    label="Supprimer l’année"
                    onConfirm={() => deleteYear.mutate(year.id)}
                    question={`Supprimer ${year.label} ?`}
                  />
                )
              }
              onSave={(draft) => updateYear.mutate({ id: year.id, ...draft })}
              submitLabel="Enregistrer"
              title={`Modifier ${year.label}`}
              trigger={<Button aria-label={`Modifier ${year.label}`} size="icon" variant="ghost" />}
              triggerLabel={<PencilIcon aria-hidden="true" />}
            />
          )}
        </div>
      ))}
    </Section>
  );
}
