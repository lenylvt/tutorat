import { fr } from "@daypicker/react/locale";
import { useState } from "react";

import { addDays } from "@/shared/calendar/iso-date";
import { formatShortDay } from "@/web/lib/format";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";
import { Calendar } from "@/web/lib/ui/calendar";
import { Group, GroupSeparator } from "@/web/lib/ui/group";
import { Popover, PopoverPopup, PopoverTrigger } from "@/web/lib/ui/popover";

// The calendar speaks local Date objects; noon keeps the day the same in every time zone.
function toDate(isoDate: string) {
  return new Date(`${isoDate}T12:00:00`);
}

function toIsoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

type DayNavigatorProps = {
  value: string;
  today: string;
  onChange: (date: string) => void;
};

/** One day at a time: arrows for the day before and after, the date itself opens a calendar, and a way back to today on its left once another day is open. */
export function DayNavigator({ value, today, onChange }: DayNavigatorProps) {
  const [isPicking, setPicking] = useState(false);

  return (
    // Full width on a phone: the date shrinks before anything leaves the screen.
    <div className="flex items-center gap-2 max-sm:w-full">
      {value !== today && (
        <Button onClick={() => onChange(today)} variant="ghost">
          Aujourd’hui
        </Button>
      )}
      <Group aria-label="Jour affiché" className="max-sm:min-w-0 max-sm:flex-1">
        <Button
          aria-label="Jour précédent"
          onClick={() => onChange(addDays(value, -1))}
          size="icon"
          variant="outline"
        >
          <ChevronLeftIcon aria-hidden="true" />
        </Button>
        <GroupSeparator />
        <Popover onOpenChange={setPicking} open={isPicking}>
          <PopoverTrigger
            render={
              <Button
                className="min-w-0 shrink justify-start tabular-nums max-sm:flex-1 sm:min-w-36"
                variant="outline"
              />
            }
          >
            <CalendarIcon aria-hidden="true" />
            <span className="truncate first-letter:uppercase">{formatShortDay(value)}</span>
          </PopoverTrigger>
          <PopoverPopup align="start" className="p-2">
            <Calendar
              defaultMonth={toDate(value)}
              locale={fr}
              mode="single"
              onSelect={(picked: Date | undefined) => {
                if (picked) {
                  onChange(toIsoDate(picked));

                  setPicking(false);
                }
              }}
              selected={toDate(value)}
            />
          </PopoverPopup>
        </Popover>
        <GroupSeparator />
        <Button
          aria-label="Jour suivant"
          onClick={() => onChange(addDays(value, 1))}
          size="icon"
          variant="outline"
        >
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </Group>
    </div>
  );
}
