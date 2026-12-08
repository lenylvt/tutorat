import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon } from "@/web/lib/icons";
import { useState } from "react";

import { formatClock } from "@/shared/calendar/format-day";
import { addDays, mondayOf } from "@/shared/calendar/iso-date";
import { weekOf } from "@/shared/calendar/school-week";
import { myLessonsQuery } from "@/web/features/lessons";
import { useSchool } from "@/web/features/session";
import { formatShortDay } from "@/web/lib/format";
import { todayInParis } from "@/web/lib/today";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { availabilityQuery } from "./tutor-queries";

/** One school week at a time: lessons and groups booked, and the periods still offered. */
export function PlanningPage() {
  const school = useSchool();
  const [weekOffset, setWeekOffset] = useState(0);
  const lessons = useQuery(myLessonsQuery("upcoming"));
  const availability = useQuery(availabilityQuery);
  const monday = addDays(mondayOf(todayInParis()), weekOffset * 7);
  const calendar = school.year ? { ...school.year, holidays: school.holidays } : null;

  const days = [...new Set(school.periods.map((period) => period.dayOfWeek))].toSorted(
    (a, b) => a - b,
  );

  const weekLetter = calendar
    ? days
        .map((day) => weekOf(addDays(monday, day - 1), calendar))
        .find((letter) => letter !== null)
    : null;

  return (
    <Page
      actions={
        <div className="flex items-center gap-1">
          <Button
            aria-label="Semaine précédente"
            disabled={weekOffset === 0}
            onClick={() => setWeekOffset(weekOffset - 1)}
            size="icon"
            variant="outline"
          >
            <ChevronLeftIcon aria-hidden="true" />
          </Button>
          <Button
            aria-label="Semaine suivante"
            disabled={weekOffset >= 3}
            onClick={() => setWeekOffset(weekOffset + 1)}
            size="icon"
            variant="outline"
          >
            <ChevronRightIcon aria-hidden="true" />
          </Button>
        </div>
      }
      description={
        weekLetter
          ? `Semaine ${weekLetter} · du ${formatShortDay(monday)}`
          : `Vacances · du ${formatShortDay(monday)}`
      }
      title="Mon planning"
    >
      {(lessons.isPending || availability.isPending) && <LoadingRows count={5} />}
      {lessons.isError && (
        <ErrorState error={lessons.error} onRetry={() => void lessons.refetch()} />
      )}
      {lessons.data &&
        availability.data &&
        days.map((day) => {
          const date = addDays(monday, day - 1);
          const letter = calendar ? weekOf(date, calendar) : null;

          const absences = availability.data.exceptions.filter(
            (exception) => exception.date === date && !exception.isAvailable,
          );

          const isAbsentAllDay = absences.some((exception) => exception.periodNumber === null);

          return (
            <Section
              description={letter ? undefined : "Lycée fermé"}
              isFlush
              key={date}
              title={formatShortDay(date)}
            >
              {letter &&
                school.periods
                  .filter((period) => period.dayOfWeek === day)
                  .map((period) => {
                    const lesson = lessons.data.find(
                      (candidate) =>
                        candidate.date === date &&
                        period.number >= candidate.periodNumber &&
                        period.number < candidate.periodNumber + candidate.periodCount,
                    );

                    const isOffered =
                      !isAbsentAllDay &&
                      !absences.some((exception) => exception.periodNumber === period.number) &&
                      availability.data.slots.some(
                        (slot) =>
                          slot.dayOfWeek === day &&
                          slot.periodNumber === period.number &&
                          slot.week === letter,
                      );

                    if (!lesson && !isOffered) {
                      return null;
                    }

                    return (
                      <div
                        className="flex min-h-11 items-center gap-3 px-4 py-2"
                        key={period.number}
                      >
                        <span className="w-14 shrink-0 text-muted-foreground tabular-nums">
                          {formatClock(period.startsAt)}
                        </span>
                        {lesson ? (
                          <Link
                            className="min-w-0 flex-1 truncate font-medium hover:underline"
                            params={{ lessonId: lesson.id }}
                            to="/seances/$lessonId"
                          >
                            {lesson.groupName ?? lesson.chapterTitle} ·{" "}
                            {lesson.roomName ?? "Salle à venir"}
                          </Link>
                        ) : (
                          <Badge variant="outline">Dispo</Badge>
                        )}
                      </div>
                    );
                  })}
            </Section>
          );
        })}
    </Page>
  );
}
