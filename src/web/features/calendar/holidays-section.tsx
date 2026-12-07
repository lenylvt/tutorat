import { PencilIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { formatShortDay } from "@/web/lib/format";
import { Section } from "@/web/lib/screen/section";
import { toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";

import type { TeamCalendar } from "./calendar-queries";
import { useCalendarMutations } from "./calendar-queries";
import { HolidayForm } from "./holiday-form";

type HolidaysSectionProps = {
  year: TeamCalendar["years"][number];
  holidays: TeamCalendar["holidays"];
  canEdit: boolean;
};

/** Days without lessons: no lesson is offered on them, and they do not count as A/B weeks. */
export function HolidaysSection({ year, holidays, canEdit }: HolidaysSectionProps) {
  const { saveHoliday, deleteHoliday } = useCalendarMutations();
  const [editingId, setEditingId] = useState<string | null>(null);

  const shown = holidays
    .filter((holiday) => holiday.schoolYearId === year.id)
    .toSorted((left, right) => left.startsOn.localeCompare(right.startsOn));

  return (
    <Section
      description="Aucune séance n’est proposée ces jours-là, et ces semaines ne comptent pas dans l’alternance A/B."
      isFlush
      title={`Vacances et jours fériés · ${year.label}`}
    >
      {shown.length === 0 && (
        <p className="px-4 py-3 text-muted-foreground">
          Ajoutez les vacances scolaires et les jours fériés de l’année.
        </p>
      )}
      {shown.map((holiday) =>
        editingId === holiday.id ? (
          <HolidayForm
            initial={{ label: holiday.label, startsOn: holiday.startsOn, endsOn: holiday.endsOn }}
            key={holiday.id}
            onCancel={() => setEditingId(null)}
            onSave={(draft) => {
              saveHoliday.mutate({ id: holiday.id, yearId: year.id, ...draft });

              setEditingId(null);
            }}
            submitLabel="Enregistrer"
          />
        ) : (
          <div className="flex min-h-11 items-center gap-2 px-4 py-2" key={holiday.id}>
            <span className="flex min-w-0 flex-1 flex-col">
              <span>{holiday.label}</span>
              <span className="text-muted-foreground text-sm tabular-nums">
                {holiday.startsOn === holiday.endsOn
                  ? formatShortDay(holiday.startsOn)
                  : `${formatShortDay(holiday.startsOn)} → ${formatShortDay(holiday.endsOn)}`}
              </span>
            </span>
            {canEdit && (
              <>
                <Button
                  aria-label={`Modifier ${holiday.label}`}
                  onClick={() => setEditingId(holiday.id)}
                  size="icon"
                  variant="ghost"
                >
                  <PencilIcon aria-hidden="true" />
                </Button>
                <Button
                  aria-label={`Supprimer ${holiday.label}`}
                  onClick={() => {
                    deleteHoliday.mutate(holiday.id, {
                      onSuccess: () => toastSuccess(`${holiday.label} supprimé`),
                    });
                  }}
                  size="icon"
                  variant="ghost"
                >
                  <Trash2Icon aria-hidden="true" />
                </Button>
              </>
            )}
          </div>
        ),
      )}
      {canEdit && (
        <HolidayForm
          initial={{ label: "", startsOn: "", endsOn: "" }}
          onSave={(draft) => saveHoliday.mutate({ id: null, yearId: year.id, ...draft })}
          submitLabel="Ajouter"
        />
      )}
    </Section>
  );
}
