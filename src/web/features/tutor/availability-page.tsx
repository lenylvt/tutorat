import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { AvailabilityGrid } from "@/web/features/tutor-offer";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";

import { ExceptionsSection } from "./exceptions-section";
import type { AvailabilitySlot } from "./tutor-queries";
import { availabilityQuery, useSaveAvailability } from "./tutor-queries";

function WeeklyEditor({ initial }: { initial: ReadonlyArray<AvailabilitySlot> }) {
  const [slots, setSlots] = useState<Array<AvailabilitySlot>>(() => [...initial]);
  const save = useSaveAvailability();

  const isDirty =
    JSON.stringify(
      slots.map((slot) => `${slot.dayOfWeek}${slot.periodNumber}${slot.week}`).toSorted(),
    ) !==
    JSON.stringify(
      initial.map((slot) => `${slot.dayOfWeek}${slot.periodNumber}${slot.week}`).toSorted(),
    );

  return (
    <Section hint="Touchez les créneaux où vous pouvez aider." title="Chaque semaine">
      <div className="flex flex-col gap-4">
        <AvailabilityGrid onChange={setSlots} slots={slots} />
        <Button
          disabled={!isDirty}
          onClick={() =>
            save.mutate(slots, { onSuccess: () => toastSuccess("Dispos enregistrées") })
          }
        >
          Enregistrer mes dispos
        </Button>
      </div>
    </Section>
  );
}

export function AvailabilityPage() {
  const availability = useQuery(availabilityQuery);

  return (
    <Page title="Mes dispos">
      {availability.isPending && <LoadingRows count={6} />}
      {availability.isError && (
        <ErrorState error={availability.error} onRetry={() => void availability.refetch()} />
      )}
      {availability.data && (
        <>
          <WeeklyEditor initial={availability.data.slots} />
          <ExceptionsSection exceptions={availability.data.exceptions} />
        </>
      )}
    </Page>
  );
}
