import { useQuery } from "@tanstack/react-query";
import { HourglassIcon } from "@/web/lib/icons";
import { useState } from "react";

import { AvailabilityGrid, ChapterPicker } from "@/web/features/tutor-offer";
import { useViewer } from "@/web/features/session";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Alert, AlertDescription, AlertTitle } from "@/web/lib/ui/alert";
import { Button } from "@/web/lib/ui/button";
import { CardPanel } from "@/web/lib/ui/card";
import { Spinner } from "@/web/lib/ui/spinner";

import {
  availabilityQuery,
  tutorChaptersQuery,
  useSaveAvailability,
  useSaveChapters,
} from "./tutor-queries";
import type { AvailabilitySlot } from "./tutor-queries";

type StepProps = { onDone: () => void };

function ChaptersEditor({ initial, onDone }: StepProps & { initial: ReadonlyArray<string> }) {
  const viewer = useViewer();
  const [selected, setSelected] = useState(() => new Set(initial));
  const save = useSaveChapters();

  return (
    <CardPanel className="flex flex-col gap-4">
      {viewer.tutorStatus === "pending" && (
        <Alert variant="info">
          <HourglassIcon aria-hidden="true" />
          <AlertTitle>Vérification en cours par l’équipe</AlertTitle>
          <AlertDescription>
            Préparez votre profil : vous recevrez des demandes dès qu’il sera validé.
          </AlertDescription>
        </Alert>
      )}
      <ChapterPicker onChange={setSelected} selected={selected} />
      <Button
        disabled={selected.size === 0 || save.isPending}
        onClick={() => save.mutate([...selected], { onSuccess: onDone })}
        size="lg"
      >
        {save.isPending && <Spinner aria-hidden="true" />}
        {selected.size === 0 ? "Cochez au moins un chapitre" : "Continuer"}
      </Button>
    </CardPanel>
  );
}

export function TutorChaptersStep({ onDone }: StepProps) {
  const chapters = useQuery(tutorChaptersQuery);

  if (chapters.data) {
    return <ChaptersEditor initial={chapters.data} onDone={onDone} />;
  }

  return (
    <CardPanel>
      {chapters.isError ? (
        <ErrorState error={chapters.error} onRetry={() => void chapters.refetch()} />
      ) : (
        <LoadingRows count={4} />
      )}
    </CardPanel>
  );
}

function AvailabilityEditor({
  initial,
  onDone,
}: StepProps & { initial: ReadonlyArray<AvailabilitySlot> }) {
  const [slots, setSlots] = useState<Array<AvailabilitySlot>>(() => [...initial]);
  const save = useSaveAvailability();

  return (
    <CardPanel className="flex flex-col gap-4">
      <AvailabilityGrid onChange={setSlots} slots={slots} />
      <Button
        disabled={save.isPending}
        onClick={() => save.mutate(slots, { onSuccess: onDone })}
        size="lg"
      >
        {save.isPending && <Spinner aria-hidden="true" />}
        {slots.length === 0 ? "Plus tard" : "Continuer"}
      </Button>
    </CardPanel>
  );
}

export function TutorAvailabilityStep({ onDone }: StepProps) {
  const availability = useQuery(availabilityQuery);

  if (availability.data) {
    return <AvailabilityEditor initial={availability.data.slots} onDone={onDone} />;
  }

  return (
    <CardPanel>
      {availability.isError ? (
        <ErrorState error={availability.error} onRetry={() => void availability.refetch()} />
      ) : (
        <LoadingRows count={4} />
      )}
    </CardPanel>
  );
}
