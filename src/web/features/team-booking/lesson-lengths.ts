/** A lesson lasts one or two periods of the bell schedule. */
export const LESSON_LENGTHS = [
  { value: "1", label: "1 heure" },
  { value: "2", label: "2 heures" },
] as const;

/** The room select's value for "let the planning pick": a select cannot hold null. */
export const DEFAULT_ROOM = "default";
