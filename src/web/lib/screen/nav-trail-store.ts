import { useSyncExternalStore } from "react";
import { z } from "zod";

const trailStepSchema = z.object({
  pathname: z.string(),
  href: z.string(),
  title: z.string().nullable(),
});

const navTrailSchema = z.object({
  /** The menu entry the trail started from: it stays lit in the menu all along. */
  entryTo: z.string(),
  /** That entry's page as it was left (its open tab, its filters). */
  entryHref: z.string(),
  /** The screens opened since, in order. */
  steps: z.array(trailStepSchema),
});

export type NavTrail = z.infer<typeof navTrailSchema>;

// One trail per history entry, so back, forward and a reload find the trail they had.
const STORAGE_KEY = "tutorat-nav-trails";
const MAX_STORED = 60;

const storedTrailsSchema = z.array(z.tuple([z.string(), navTrailSchema]));

let trails: Map<string, NavTrail> | null = null;
let current: NavTrail | null = null;
const listeners = new Set<() => void>();

function storedTrails() {
  if (trails) {
    return trails;
  }

  const parsed = storedTrailsSchema.safeParse(
    JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]"),
  );

  trails = new Map(parsed.success ? parsed.data : []);

  return trails;
}

function persist(stored: Map<string, NavTrail>) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...stored]));
  } catch {
    // A full or blocked storage only loses the trail on reload; navigation goes on.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

/** The trail a history entry had, when it was seen before (back, forward, reload). */
export function storedTrailFor(historyKey: string) {
  return storedTrails().get(historyKey) ?? null;
}

export function currentTrail() {
  return current;
}

/** Called by the shell at each navigation and when the screen's title arrives. */
export function setCurrentTrail(historyKey: string, trail: NavTrail | null) {
  current = trail;

  if (trail) {
    const stored = storedTrails();

    // Re-inserted, so the oldest entries are the first to go.
    stored.delete(historyKey);

    stored.set(historyKey, trail);

    for (const key of stored.keys()) {
      if (stored.size <= MAX_STORED) {
        break;
      }

      stored.delete(key);
    }

    persist(stored);
  }

  for (const listener of listeners) {
    listener();
  }
}

export function useNavTrail() {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}
