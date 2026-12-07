import { useQuery } from "@tanstack/react-query";
import { CalendarIcon, PlusIcon } from "lucide-react";

import { weekOf } from "@/shared/calendar/school-week";
import { canAdminister } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { formatShortDay } from "@/web/lib/format";
import { KeyFigures } from "@/web/lib/screen/key-figures";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { todayInParis } from "@/web/lib/today";
import { Button } from "@/web/lib/ui/button";

import { BellScheduleSection } from "./bell-schedule-section";
import { teamCalendarQuery, useCalendarMutations } from "./calendar-queries";
import type { TeamCalendar } from "./calendar-queries";
import type { CalendarTab } from "./calendar-search";
import { HolidaysSection } from "./holidays-section";
import { YearDialog } from "./year-dialog";
import { YearsSection } from "./years-section";

/** What the team checks first: the year, this week, the next break and the day's hours. */
function CalendarFigures({ calendar }: { calendar: TeamCalendar }) {
  const today = todayInParis();
  const year = calendar.years.find((candidate) => candidate.isCurrent);
  const holidays = calendar.holidays.filter((holiday) => holiday.schoolYearId === year?.id);
  const week = year ? weekOf(today, { ...year, holidays }) : null;

  const nextHoliday = holidays
    .filter((holiday) => holiday.endsOn >= today)
    .toSorted((left, right) => left.startsOn.localeCompare(right.startsOn))[0];

  return (
    <KeyFigures
      figures={[
        { label: "Année en cours", value: year?.label ?? "Aucune" },
        { label: "Cette semaine", value: week ? `Semaine ${week}` : "Pas de cours" },
        {
          label: "Prochaines vacances",
          value: nextHoliday ? formatShortDay(nextHoliday.startsOn) : "Aucune",
        },
        {
          label: "Heures de cours par jour",
          value: new Set(calendar.periods.map((period) => period.number)).size,
        },
      ]}
    />
  );
}

type CalendarPageProps = {
  tab: CalendarTab | undefined;
  onTabChange: (tab: CalendarTab) => void;
};

/** The school year, its holidays and its hours: what every lesson time is computed from. */
export function CalendarPage({ tab = "annees", onTabChange }: CalendarPageProps) {
  const calendar = useQuery(teamCalendarQuery);
  const canEdit = canAdminister(useViewer().roles);
  const { createYear } = useCalendarMutations();
  const data = calendar.data;
  const currentYear = data?.years.find((year) => year.isCurrent);

  return (
    <Page
      actions={
        canEdit &&
        tab === "annees" && (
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
        )
      }
      description="Les séances ne sont proposées qu’aux heures de cours, hors vacances."
      title="Calendrier"
    >
      {calendar.isPending && <LoadingRows count={6} />}
      {calendar.isError && (
        <ErrorState error={calendar.error} onRetry={() => void calendar.refetch()} />
      )}
      {data && (
        <>
          <CalendarFigures calendar={data} />
          <PageTabs
            onChange={onTabChange}
            tabs={[
              { value: "annees", label: "Années", count: data.years.length },
              {
                value: "vacances",
                label: "Vacances",
                count: data.holidays.filter((holiday) => holiday.schoolYearId === currentYear?.id)
                  .length,
              },
              { value: "horaires", label: "Horaires" },
            ]}
            value={tab}
          />
          {tab === "annees" && <YearsSection canEdit={canEdit} years={data.years} />}
          {tab === "vacances" &&
            (currentYear ? (
              <HolidaysSection canEdit={canEdit} holidays={data.holidays} year={currentYear} />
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
          {tab === "horaires" && <BellScheduleSection canEdit={canEdit} periods={data.periods} />}
        </>
      )}
    </Page>
  );
}
