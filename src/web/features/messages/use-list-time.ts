import { useState } from "react";

import { dayOf, formatListTime } from "./message-time";

/** Today and yesterday are read once per mount, so a render stays pure. */
export function useListTime() {
  const [today] = useState(() => dayOf(new Date()));
  const [yesterday] = useState(() => dayOf(new Date(Date.now() - 86_400_000)));

  return (at: string | null) => (at === null ? null : formatListTime(at, today, yesterday));
}
