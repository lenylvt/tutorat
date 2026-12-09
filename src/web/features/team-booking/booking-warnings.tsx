import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { z } from "zod";

import type { bookingCheckSchema } from "@/shared/team/lesson-edits";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { TriangleAlertIcon } from "@/web/lib/icons";
import { Alert, AlertDescription, AlertTitle } from "@/web/lib/ui/alert";

export type BookingCheck = z.infer<typeof bookingCheckSchema>;

/**
 * The rules the team is about to get past, shown before it confirms: it may still go ahead.
 * Nothing shows until the booking is complete enough to check.
 */
export function BookingWarnings({ booking }: { booking: BookingCheck | null }) {
  const warnings = useQuery({
    queryKey: ["team", "booking-warnings", booking],
    queryFn: async () =>
      booking === null
        ? { warnings: [] }
        : call(api.api.team.lessons.warnings.$post({ json: booking })),
    enabled: booking !== null,
    // The last answer stays while the next one loads, so the list never blinks at each change.
    placeholderData: keepPreviousData,
  });

  const shown = booking === null ? [] : (warnings.data?.warnings ?? []);

  if (shown.length === 0) {
    return null;
  }

  return (
    <Alert aria-live="polite" variant="warning">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>À savoir avant de valider</AlertTitle>
      <AlertDescription>
        <ul className="flex list-disc flex-col gap-1 ps-4">
          {shown.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
