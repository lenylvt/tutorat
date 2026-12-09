import { useSchool } from "@/web/features/session";
import { SlotPicker } from "@/web/lib/controls/slot-picker";

import type { OpenSlot } from "./request-queries";

type TutorSlotPickerProps = {
  slots: ReadonlyArray<OpenSlot>;
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
};

// Four weeks ahead at most: further out, neither side can say yet whether they will be free.
const MAX_WEEKS = 4;

/** The slot picker for a help request: several slots, each with how many tutors are free. */
export function TutorSlotPicker({ slots, selected, onChange }: TutorSlotPickerProps) {
  const school = useSchool();

  return (
    <SlotPicker
      calendar={school.year ? { ...school.year, holidays: school.holidays } : null}
      maxWeeks={MAX_WEEKS}
      onChange={onChange}
      peopleLabel={{ singular: "tuteur libre", plural: "tuteurs libres" }}
      selected={selected}
      slots={slots.map((slot) => ({ ...slot, peopleCount: slot.tutorCount }))}
    />
  );
}
