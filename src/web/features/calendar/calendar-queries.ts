import { queryOptions } from "@tanstack/react-query";
import type { z } from "zod";
import { pendingId } from "@/web/lib/pending-id";

import type { holidaySchema, schoolYearSchema } from "@/shared/team/calendar";
import { schoolQuery } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

const school = api.api.team.school;

async function fetchCalendar() {
  return call(school.calendar.$get());
}

export const teamCalendarQuery = queryOptions({
  queryKey: ["team", "calendar"],
  queryFn: fetchCalendar,
});

export type TeamCalendar = Awaited<ReturnType<typeof fetchCalendar>>;

export type YearDraft = z.infer<typeof schoolYearSchema>;

export type HolidayDraft = z.infer<typeof holidaySchema>;

function useCalendarMutation<Input, Output>(
  mutationFn: (input: Input) => Promise<Output>,
  apply: (current: TeamCalendar, input: Input) => TeamCalendar,
) {
  return useOptimisticMutation({
    queryKey: teamCalendarQuery.queryKey,
    mutationFn,
    apply,
    invalidate: [teamCalendarQuery.queryKey, schoolQuery.queryKey],
  });
}

/** Years, holidays and the bell schedule: every change shows at once and rolls back if refused. */
export function useCalendarMutations() {
  const createYear = useCalendarMutation(
    async (draft: YearDraft) => call(school.years.$post({ json: draft })),
    (current, draft) => ({
      ...current,
      years: [
        ...current.years,
        {
          ...draft,
          id: pendingId(),
          isCurrent: current.years.length === 0,
          archivedAt: null,
        },
      ],
    }),
  );

  const updateYear = useCalendarMutation(
    async ({ id, ...draft }: YearDraft & { id: string }) =>
      call(school.years[":id"].$patch({ param: { id }, json: draft })),
    (current, { id, ...draft }) => ({
      ...current,
      years: current.years.map((year) => (year.id === id ? { ...year, ...draft } : year)),
    }),
  );

  const makeCurrent = useCalendarMutation(
    async (id: string) => call(school.years[":id"].current.$post({ param: { id } })),
    (current, id) => ({
      ...current,
      years: current.years.map((year) => ({ ...year, isCurrent: year.id === id })),
    }),
  );

  const deleteYear = useCalendarMutation(
    async (id: string) => call(school.years[":id"].$delete({ param: { id } })),
    (current, id) => ({
      ...current,
      years: current.years.filter((year) => year.id !== id),
      holidays: current.holidays.filter((holiday) => holiday.schoolYearId !== id),
    }),
  );

  const saveHoliday = useCalendarMutation(
    async ({ id, yearId, ...draft }: HolidayDraft & { id: string | null; yearId: string }) =>
      id === null
        ? call(school.years[":id"].holidays.$post({ param: { id: yearId }, json: draft }))
        : call(school.holidays[":id"].$patch({ param: { id }, json: draft })),
    (current, { id, yearId, ...draft }) => ({
      ...current,
      holidays:
        id === null
          ? [...current.holidays, { ...draft, id: pendingId(), schoolYearId: yearId }]
          : current.holidays.map((holiday) =>
              holiday.id === id ? { ...holiday, ...draft } : holiday,
            ),
    }),
  );

  const deleteHoliday = useCalendarMutation(
    async (id: string) => call(school.holidays[":id"].$delete({ param: { id } })),
    (current, id) => ({
      ...current,
      holidays: current.holidays.filter((holiday) => holiday.id !== id),
    }),
  );

  const savePeriods = useCalendarMutation(
    async (periods: TeamCalendar["periods"]) =>
      call(
        school.periods.$put({
          json: {
            periods: periods.map(({ dayOfWeek, number, startsAt, endsAt }) => ({
              dayOfWeek,
              number,
              startsAt,
              endsAt,
            })),
          },
        }),
      ),
    (current, periods) => ({ ...current, periods }),
  );

  return {
    createYear,
    updateYear,
    deleteYear,
    makeCurrent,
    saveHoliday,
    deleteHoliday,
    savePeriods,
  };
}
