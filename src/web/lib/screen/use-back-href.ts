import { useNavTrail } from "./nav-trail-store";

/** Where a back button goes: the screen before this one in the trail, else `fallback`. */
export function useBackHref(fallback: string) {
  const trail = useNavTrail();

  if (!trail || trail.steps.length === 0) {
    return fallback;
  }

  return trail.steps.at(-2)?.href ?? trail.entryHref;
}
