import { useCallback, useState } from "react";
import { z } from "zod";

const STORAGE_KEY = "tutorat-nav-collapsed";
const collapsedGroupsSchema = z.array(z.string());

function readCollapsedGroups() {
  try {
    const parsed = collapsedGroupsSchema.safeParse(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"),
    );

    return new Set(parsed.success ? parsed.data : []);
  } catch {
    // Private mode or a corrupt value: start with every group open.
    return new Set<string>();
  }
}

/** Which sidebar groups the person folded, kept on this device. */
export function useCollapsedGroups() {
  const [collapsed, setCollapsed] = useState(readCollapsedGroups);

  const toggle = useCallback((label: string) => {
    setCollapsed((current) => {
      const next = new Set(current);

      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      } catch (error) {
        console.warn("Navigation state not saved.", error);
      }

      return next;
    });
  }, []);

  return { collapsed, toggle };
}
