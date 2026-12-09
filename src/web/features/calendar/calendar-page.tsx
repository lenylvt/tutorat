import { useQuery } from "@tanstack/react-query";
import { CalendarIcon, PlusIcon } from "@/web/lib/icons";

import { canAdminister } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { Toolbar } from "@/web/lib/screen/toolbar";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";

import { BellScheduleSection } from "./bell-schedule-section";
import { teamCalendarQuery, useCalendarMutations } from "./calendar-queries";
import type { CalendarTab } from "./calendar-search";
import { HolidaysSection } from "./holidays-section";
import { YearDialog } from "./year-dialog";
import { YearsSection } from "./years-section";

type CalendarPageProps = {
  tab: CalendarTab | undefined;
  onTabChange: (tab: CalendarTab) => void;
};

/** The school year, its holidays and its hours: what every lesson time is computed from. */
export function CalendarPage({ tab = "annees", onTabChange }: CalendarPageProps) {
  const calendar = useQuery(teamCalendarQuery);
  const canEdit = canAdminister(useViewer().roles);
  const { createYear } = useCalendarMutations();
  const schoolCalendar = calendar.data;
  const currentYear = schoolCalendar?.years.find((year) => year.isCurrent);

  return (
    <Page
      hint="Les séances ne sont proposées qu’aux heures de cours, hors vacances."
      title="Calendrier"
    >
      {calendar.isPending && <LoadingRows count={6} />}
      {calendar.isError && (
        <ErrorState error={calendar.error} onRetry={() => void calendar.refetch()} />
      )}
      {schoolCalendar && (
        <>
          <PageTabs
            onChange={onTabChange}
            tabs={[
              { value: "annees", label: "Années", count: schoolCalendar.years.length },
              {
                value: "vacances",
                label: "Vacances",
                count: schoolCalendar.holidays.filter(
                  (holiday) => holiday.schoolYearId === currentYear?.id,
                ).length,
              },
              { value: "horaires", label: "Horaires" },
            ]}
            value={tab}
          />
          {tab === "annees" && (
            <>
              {canEdit && (
                <Toolbar
                  actions={
                    <YearDialog
                      onSave={(draft) => createYear.mutate(draft)}
                      submitLabel="Ajouter l’année"
                      title="Nouvelle année scolaire"
                      trigger={<Button />}
                      triggerLabel={
                        <>
                          <PlusIcon aria-hidden="true" />
                          Ajouter une année
                        </>
                      }
                    />
                  }
                />
              )}
              <YearsSection canEdit={canEdit} years={schoolCalendar.years} />
            </>
          )}
          {tab === "vacances" &&
            (currentYear ? (
              <HolidaysSection
                canEdit={canEdit}
                holidays={schoolCalendar.holidays}
                year={currentYear}
              />
            ) : (
              <EmptyState
                action={
                  <Button onClick={() => onTabChange("annees")} variant="outline">
                    Voir les années
                  </Button>
                }
                description="Les vacances se rattachent à l’année en cours : créez-la ou rendez-en une courante."
                icon={CalendarIcon}
                title="Aucune année en cours"
              />
            ))}
          {tab === "horaires" && (
            <BellScheduleSection canEdit={canEdit} periods={schoolCalendar.periods} />
          )}
        </>
      )}
    </Page>
  );
}
