import { useQuery } from "@tanstack/react-query";
import { HourglassIcon } from "@/web/lib/icons";
import { useState } from "react";

import { AvailabilityGrid, ChapterPicker } from "@/web/features/tutor-offer";
import { useViewer } from "@/web/features/session";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Alert, AlertDescription, AlertTitle } from "@/web/lib/ui/alert";

import {
  availabilityQuery,
  tutorChaptersQuery,
  useSaveAvailability,
  useSaveChapters,
} from "./tutor-queries";
import type { AvailabilitySlot } from "./tutor-queries";

type StepProps = {
  onDone: () => void;
  /** The id the first visit's Continue button submits. */
  formId: string;
};

function ChaptersEditor({
  initial,
  onDone,
  formId,
}: StepProps & { initial: ReadonlyArray<string> }) {
  const viewer = useViewer();
  const [selected, setSelected] = useState(() => new Set(initial));
  const [error, setError] = useState<string | null>(null);
  const save = useSaveChapters();

  return (
    <form
      className="flex flex-col gap-4"
      id={formId}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        if (selected.size === 0) {
          setError("Choisissez au moins un chapitre.");

          return;
        }

        save.mutate([...selected], { onSuccess: onDone });
      }}
    >
      {viewer.tutorStatus === "pending" && (
        <Alert variant="info">
          <HourglassIcon aria-hidden="true" />
          <AlertTitle>Vérification en cours par l’équipe</AlertTitle>
          <AlertDescription>
            Préparez votre profil : vous recevrez des demandes dès qu’il sera validé.
          </AlertDescription>
        </Alert>
      )}
      <ChapterPicker
        onChange={(next) => {
          setSelected(next);

          setError(null);
        }}
        selected={selected}
      />
      {error && (
        <p className="text-destructive-foreground text-sm" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

export function TutorChaptersStep({ onDone, formId }: StepProps) {
  const chapters = useQuery(tutorChaptersQuery);

  if (chapters.data) {
    return <ChaptersEditor formId={formId} initial={chapters.data} onDone={onDone} />;
  }

  return chapters.isError ? (
    <ErrorState error={chapters.error} onRetry={() => void chapters.refetch()} />
  ) : (
    <LoadingRows count={4} />
  );
}

function AvailabilityEditor({
  initial,
  onDone,
  formId,
}: StepProps & { initial: ReadonlyArray<AvailabilitySlot> }) {
  const [slots, setSlots] = useState<Array<AvailabilitySlot>>(() => [...initial]);
  const save = useSaveAvailability();

  return (
    <form
      id={formId}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        save.mutate(slots, { onSuccess: onDone });
      }}
    >
      <AvailabilityGrid onChange={setSlots} slots={slots} />
    </form>
  );
}

export function TutorAvailabilityStep({ onDone, formId }: StepProps) {
  const availability = useQuery(availabilityQuery);

  if (availability.data) {
    return <AvailabilityEditor formId={formId} initial={availability.data.slots} onDone={onDone} />;
  }

  return availability.isError ? (
    <ErrorState error={availability.error} onRetry={() => void availability.refetch()} />
  ) : (
    <LoadingRows count={4} />
  );
}
