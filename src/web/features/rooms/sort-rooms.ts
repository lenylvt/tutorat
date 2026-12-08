// Numeric, so "Salle 102" comes before "Salle 1010".
const NAME_ORDER = new Intl.Collator("fr", { numeric: true });

/** The default room first, then the others by name in number order. */
export function sortRooms<Room extends { name: string; isDefault: boolean }>(
  rooms: ReadonlyArray<Room>,
) {
  return rooms.toSorted(
    (left, right) =>
      Number(right.isDefault) - Number(left.isDefault) || NAME_ORDER.compare(left.name, right.name),
  );
}
