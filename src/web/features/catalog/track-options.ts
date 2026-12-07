import { TRACK_LABELS } from "@/shared/levels";
import type { Track } from "@/shared/levels";

export type TrackChoice = Track | "all";

/** "Toutes les voies" stands for a null track: the subject or chapter is common to both. */
export const TRACK_OPTIONS = [
  { value: "all", label: "Toutes les voies" },
  { value: "generale", label: TRACK_LABELS.generale },
  { value: "stmg", label: TRACK_LABELS.stmg },
] satisfies ReadonlyArray<{ value: TrackChoice; label: string }>;

export function toTrackChoice(track: Track | null) {
  const choice: TrackChoice = track ?? "all";

  return choice;
}

export function fromTrackChoice(choice: TrackChoice) {
  return choice === "all" ? null : choice;
}
