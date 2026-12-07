type Slot = { date: string; periodNumber: number };

export function slotKey(slot: Slot) {
  return `${slot.date}#${slot.periodNumber}`;
}

/** Back from "date#period" keys to the slots the API expects. */
export function parseSlotKeys(keys: Iterable<string>) {
  return [...keys].flatMap((key) => {
    const [date, period] = key.split("#");
    const periodNumber = Number(period);

    return date && Number.isInteger(periodNumber) ? [{ date, periodNumber }] : [];
  });
}
