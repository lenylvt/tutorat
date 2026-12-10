import type { KeyboardEvent } from "react";

/** Up and down walk the conversations; from the search box, down enters the list. */
export function moveRowFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
    return;
  }

  const step = event.key === "ArrowDown" ? 1 : -1;
  const rows = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-conversation-row]")];
  const current = rows.findIndex((row) => row.matches(":focus"));
  const isInSearch = document.activeElement?.matches("input") ?? false;

  if (current === -1 && !(isInSearch && step === 1)) {
    return;
  }

  event.preventDefault();

  rows[current === -1 ? 0 : current + step]?.focus();
}
