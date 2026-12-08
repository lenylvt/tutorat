import { useState } from "react";

import type { ChatMessage } from "../../message-queries";
import { findMatches } from "./find-matches";

/**
 * Finding words in the open thread: the messages that contain them, oldest first, and the one
 * shown now, which starts at the newest like any messenger's search.
 */
export function useThreadSearch(messages: ReadonlyArray<ChatMessage>) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQueryState] = useState("");
  // Null follows the newest match, so typing a few more letters keeps the reader at the bottom.
  const [position, setPosition] = useState<number | null>(null);

  const matchIds = isOpen
    ? messages.flatMap((message) =>
        !message.deletedAt && findMatches(message.body, query).length > 0 ? [message.id] : [],
      )
    : [];

  const count = matchIds.length;
  const index = position === null ? count - 1 : Math.min(position, count - 1);

  function step(by: number) {
    if (count > 0) {
      setPosition((index + by + count) % count);
    }
  }

  return {
    isOpen,
    query,
    count,
    index,
    currentId: matchIds[index] ?? null,
    open: () => setIsOpen(true),
    close: () => {
      setIsOpen(false);

      setQueryState("");

      setPosition(null);
    },
    setQuery: (value: string) => {
      setQueryState(value);

      setPosition(null);
    },
    older: () => step(-1),
    newer: () => step(1),
  };
}

export type ThreadSearch = ReturnType<typeof useThreadSearch>;
