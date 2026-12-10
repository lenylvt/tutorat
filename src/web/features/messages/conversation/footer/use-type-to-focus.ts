import { useEffect } from "react";
import type { RefObject } from "react";

/**
 * With a physical keyboard, starting to type anywhere on the conversation writes in the composer.
 * Only a character does it, so Tab, shortcuts and screen reader keys keep working.
 */
export function useTypeToFocus(inputRef: RefObject<HTMLTextAreaElement | null>) {
  useEffect(() => {
    function focusComposer(event: KeyboardEvent) {
      const isCharacter =
        event.key.length === 1 && event.key !== " " && !event.metaKey && !event.ctrlKey;

      // Nothing else has the focus: not a field, a button or an open dialog.
      if (isCharacter && !event.altKey && document.activeElement === document.body) {
        inputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", focusComposer);

    return () => window.removeEventListener("keydown", focusComposer);
  }, [inputRef]);
}
