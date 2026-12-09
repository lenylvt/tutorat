import type { ReactNode } from "react";

type ToolbarProps = {
  /** What the list lets you start ("Nouveau groupe"): always first, in the same place. */
  actions?: ReactNode;
  /** The search and the filters, after the actions. */
  children?: ReactNode;
};

/**
 * The row above a list, the same on every tab so switching tabs moves nothing: actions, then
 * search and filters. On a phone each, buttons included, takes its own full-width line.
 */
export function Toolbar({ actions, children }: ToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 max-sm:flex-col max-sm:items-stretch">
      {actions && (
        <div className="flex flex-wrap gap-2 empty:hidden max-sm:flex-col">{actions}</div>
      )}
      {children}
    </div>
  );
}
