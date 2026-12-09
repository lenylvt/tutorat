/** The list with the value added or taken out. */
export function toggled<Value>(list: ReadonlyArray<Value>, value: Value, isOn: boolean) {
  return isOn ? [...list, value] : list.filter((candidate) => candidate !== value);
}
