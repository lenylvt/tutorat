import { useQuery } from "@tanstack/react-query";
import { CalendarIcon, PencilIcon, PlusIcon } from "lucide-react";

import { canAdminister } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { formatShortDay } from "@/web/lib/format";
import { DeleteButton } from "@/web/lib/controls/delete-button";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { BellScheduleSection } from "./bell-schedule-section";
import { teamCalendarQuery, useCalendarMutations } from "./calendar-queries";
import { HolidaysSection } from "./holidays-section";
import { YearDialog } from "./year-dialog";

/** The school year, its holidays and its hours: what every lesson time is computed from. */
export function CalendarPage() {
  const calendar = useQuery(teamCalendarQuery);
  const canEdit = canAdminister(useViewer().roles);
  const { createYear, updateYear, deleteYear, makeCurrent } = useCalendarMutations();
  const years = calendar.data?.years ?? [];
  const currentYear = years.find((year) => year.isCurrent);

  const addYear = canEdit && (
    <YearDialog
      onSave={(draft) => createYear.mutate(draft)}
      submitLabel="Ajouter l’année"
      title="Nouvelle année scolaire"
      trigger={<Button size="sm" variant="outline" />}
      triggerLabel={
        <>
          <PlusIcon aria-hidden="true" />
          Ajouter
        </>
      }
    />
  );

  return (
    <Page
      title="Calendrier"
      description="Les séances ne sont proposées qu’aux heures de cours, hors vacances."
    >
      {calendar.isPending && <LoadingRows count={6} />}
      {calendar.isError && (
        <ErrorState error={calendar.error} onRetry={() => void calendar.refetch()} />
      )}
      {calendar.data && (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <Section action={addYear} isFlush title="Années scolaires">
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
                      {formatShortDay(year.startsOn)} → {formatShortDay(year.endsOn)} · 1re semaine
                      A le {formatShortDay(year.firstWeekAOn)}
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
                      trigger={
                        <Button aria-label={`Modifier ${year.label}`} size="icon" variant="ghost" />
                      }
                      triggerLabel={<PencilIcon aria-hidden="true" />}
                    />
                  )}
                </div>
              ))}
            </Section>
            {currentYear && (
              <HolidaysSection
                canEdit={canEdit}
                holidays={calendar.data.holidays}
                year={currentYear}
              />
            )}
          </div>
          <BellScheduleSection canEdit={canEdit} periods={calendar.data.periods} />
        </div>
      )}
    </Page>
  );
}
