import { useForm, useStore } from "@tanstack/react-form";
import { useState } from "react";

import { formatClock } from "@/shared/calendar/format-day";
import { dayOfWeek } from "@/shared/calendar/iso-date";
import { weekOf } from "@/shared/calendar/school-week";
import { weeklyDates } from "@/shared/calendar/weekly-dates";
import { openHourSchema } from "@/shared/open-hours";
import { useSchool, useSession } from "@/web/features/session";
import { formatCountOf, formatShortDay } from "@/web/lib/format";
import { ArrowRightIcon, PresentationIcon } from "@/web/lib/icons";
import { StepFrame } from "@/web/lib/screen/step-frame";
import { todayInParis } from "@/web/lib/today";
import { Button } from "@/web/lib/ui/button";
import { Spinner } from "@/web/lib/ui/spinner";

import { audienceSummary } from "../audience-summary";
import { chapterFitsAudience } from "../chapter-fits-audience";
import type { OpenHourStepSlug } from "../new-open-hour-search";
import { AudienceStep } from "./audience-step";
import { OPEN_HOUR_STEPS, OPEN_HOUR_STEP_COPY } from "./open-hour-steps";
import type { OpenHourStepKey } from "./open-hour-steps";
import { ReviewStep } from "./review-step";
import { MAX_PLACES, RoomStep } from "./room-step";
import { TopicStep } from "./topic-step";
import { useCreateOpenHours } from "./use-create-open-hours";
import type { NewOpenHour } from "./use-create-open-hours";
import { WhenStep } from "./when-step";

// Without room planning the third step only asks for places, and says so.
const PLACES_ONLY_COPY = {
  ...OPEN_HOUR_STEP_COPY.room,
  label: "Places",
  title: "Pour combien d’élèves ?",
  description: "Les inscriptions se ferment quand la séance est pleine.",
};

type OpenHourFormProps = {
  step: OpenHourStepSlug | undefined;
  onStepChange: (step: OpenHourStepSlug) => void;
};

/**
 * What the session is about, when, where and for how many, who sees it, then a read-back with
 * the message: one step at a time, like the help request. Each answer narrows the next (the
 * length the starts, the slot the rooms, the room the places). The step lives in the URL so the
 * back gesture goes one step back.
 */
export function OpenHourForm({ step: stepSlug, onStepChange }: OpenHourFormProps) {
  const school = useSchool();
  const { features } = useSession();
  const create = useCreateOpenHours();
  const [stepError, setStepError] = useState<string | null>(null);

  const defaultValues: NewOpenHour = {
    subjectId: "",
    audience: { levels: [], tracks: [], classIds: [], chapterIds: [] },
    date: todayInParis(),
    periodNumber: 0,
    periodCount: 1,
    roomId: null,
    capacity: 12,
    description: "",
    weeks: 1,
  };

  const form = useForm({
    defaultValues,
    validators: { onSubmit: openHourSchema },
    onSubmit: ({ value }) => create.mutate(value),
  });

  const values = useStore(form.store, (state) => state.values);

  // Each step checks only its own answer, so the error shows where it can be fixed.
  function stepProblem(step: OpenHourStepKey) {
    if (step === "topic" && values.subjectId === "") {
      return "Choisissez une matière.";
    }

    if (step === "when" && values.periodNumber === 0) {
      return "Choisissez l’heure de début.";
    }

    return null;
  }

  const steps = OPEN_HOUR_STEPS;

  const wanted = Math.max(
    0,
    steps.findIndex((key) => OPEN_HOUR_STEP_COPY[key].slug === stepSlug),
  );

  // A step opens only once the ones before it are answered: after a reload, or a shared link.
  const blocking = steps.findIndex((key, index) => index < wanted && stepProblem(key) !== null);
  const stepIndex = blocking === -1 ? wanted : blocking;
  const step = steps[stepIndex] ?? "audience";
  const isLast = stepIndex === steps.length - 1;

  const copyOf = (key: OpenHourStepKey) =>
    key === "room" && !features.rooms ? PLACES_ONLY_COPY : OPEN_HOUR_STEP_COPY[key];

  const copy = copyOf(step);

  // The slide follows the move, whether it came from a button or the phone's back gesture.
  const [shown, setShown] = useState<{ index: number; direction: 1 | -1 }>({
    index: stepIndex,
    direction: 1,
  });

  if (shown.index !== stepIndex) {
    setShown({ index: stepIndex, direction: stepIndex > shown.index ? 1 : -1 });
  }

  function goTo(index: number) {
    const next = steps[index];

    setStepError(null);

    if (next) {
      onStepChange(OPEN_HOUR_STEP_COPY[next].slug);
    }
  }

  const slot = {
    date: values.date,
    periodNumber: values.periodNumber,
    periodCount: values.periodCount,
  };

  const calendar = school.year ? { ...school.year, holidays: school.holidays } : null;

  const dates = weeklyDates(
    values.date,
    values.weeks,
    (date) => calendar !== null && weekOf(date, calendar) !== null,
  );

  const dayPeriods = school.periods.filter((period) => period.dayOfWeek === dayOfWeek(values.date));
  const firstPeriod = dayPeriods.find((period) => period.number === values.periodNumber);

  const lastPeriod = dayPeriods.find(
    (period) => period.number === values.periodNumber + values.periodCount - 1,
  );

  const subject = school.subjects.find((candidate) => candidate.id === values.subjectId);
  const room = school.rooms.find((candidate) => candidate.id === values.roomId);

  const chapterTitles = school.chapters
    .filter((chapter) => values.audience.chapterIds.includes(chapter.id))
    .map((chapter) => chapter.title);

  const summary = [
    { label: "Élèves", value: audienceSummary({ ...values.audience, chapterIds: [] }, school) },
    {
      label: "Sujet",
      value: [subject?.name ?? "", ...chapterTitles].filter((part) => part !== "").join(" · "),
    },
    {
      label: "Créneau",
      value:
        firstPeriod && lastPeriod
          ? `${formatShortDay(values.date)}, ${formatClock(firstPeriod.startsAt)} – ${formatClock(lastPeriod.endsAt)}`
          : formatShortDay(values.date),
    },
    ...(dates.length > 1
      ? [
          {
            label: "Répété",
            value: `${dates.length} semaines, jusqu’au ${formatShortDay(dates.at(-1) ?? values.date)}`,
          },
        ]
      : []),
    ...(features.rooms ? [{ label: "Salle", value: room?.name ?? "Sans salle" }] : []),
    { label: "Places", value: formatCountOf(values.capacity, "place") },
  ];

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        // Enter on any step moves on; only the last one opens the session.
        if (!isLast) {
          const problem = stepProblem(step);

          if (problem) {
            setStepError(problem);
          } else {
            goTo(stepIndex + 1);
          }

          return;
        }

        void form.handleSubmit();
      }}
    >
      <StepFrame
        current={stepIndex}
        description={copy.description}
        direction={shown.direction}
        next={
          isLast ? (
            <Button disabled={create.isPending} type="submit">
              {create.isPending ? (
                <Spinner aria-hidden="true" />
              ) : (
                <PresentationIcon aria-hidden="true" />
              )}
              {dates.length > 1 ? `Ouvrir les ${dates.length} séances` : "Ouvrir la séance"}
            </Button>
          ) : (
            <Button type="submit">
              Suivant
              <ArrowRightIcon aria-hidden="true" />
            </Button>
          )
        }
        onBack={() => goTo(stepIndex - 1)}
        onStepSelect={goTo}
        steps={steps.map((key) => ({ key, label: copyOf(key).label }))}
        title={copy.title}
      >
        {step === "audience" && (
          <AudienceStep
            onChange={(audience) => {
              const fitting = school.chapters.filter((chapter) =>
                chapterFitsAudience(chapter, audience),
              );

              // Chapters of levels or voies no longer chosen would hide the session from everyone.
              form.setFieldValue("audience", {
                ...audience,
                chapterIds: audience.chapterIds.filter((chapterId) =>
                  fitting.some((chapter) => chapter.id === chapterId),
                ),
              });

              // A subject these students do not study is no longer offered: pick again.
              if (!fitting.some((chapter) => chapter.subjectId === values.subjectId)) {
                form.setFieldValue("subjectId", "");
              }
            }}
            value={values.audience}
          />
        )}
        {step === "topic" && (
          <TopicStep
            audience={values.audience}
            error={stepError}
            onChaptersChange={(chapterIds) =>
              form.setFieldValue("audience", (audience) => ({ ...audience, chapterIds }))
            }
            onSubjectChange={(subjectId) => {
              form.setFieldValue("subjectId", subjectId);

              form.setFieldValue("audience", (audience) => ({ ...audience, chapterIds: [] }));

              setStepError(null);
            }}
            subjectId={values.subjectId}
          />
        )}
        {step === "when" && (
          <WhenStep
            error={stepError}
            onPeriodCountChange={(count) => {
              form.setFieldValue("periodCount", count);

              // A start that no longer fits the new length would be refused: pick again.
              form.setFieldValue("periodNumber", 0);

              form.setFieldValue("roomId", null);
            }}
            onPickedChange={(picked) => {
              form.setFieldValue("date", picked?.date ?? todayInParis());

              form.setFieldValue("periodNumber", picked?.periodNumber ?? 0);

              // Rooms are open per slot: the one chosen for another time may not be.
              form.setFieldValue("roomId", null);

              setStepError(null);
            }}
            onWeeksChange={(weeks) => form.setFieldValue("weeks", weeks)}
            periodCount={values.periodCount}
            picked={
              values.periodNumber > 0
                ? { date: values.date, periodNumber: values.periodNumber }
                : null
            }
            weeks={values.weeks}
          />
        )}
        {step === "room" && (
          <RoomStep
            capacity={values.capacity}
            hasRooms={features.rooms}
            onCapacityChange={(capacity) => form.setFieldValue("capacity", capacity)}
            onRoomChange={(roomId, maxPlaces) => {
              form.setFieldValue("roomId", roomId);

              form.setFieldValue("capacity", (capacity) =>
                Math.max(1, Math.min(capacity, maxPlaces, MAX_PLACES)),
              );
            }}
            roomId={values.roomId}
            slot={slot}
          />
        )}
        {step === "review" && (
          <ReviewStep
            description={values.description}
            onDescriptionChange={(description) => form.setFieldValue("description", description)}
            summary={summary}
          />
        )}
      </StepFrame>
    </form>
  );
}
