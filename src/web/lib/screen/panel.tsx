import type { ReactNode } from "react";

type PanelProps = {
  /** What the tab shows right now (a week, a period), leading the row. */
  heading?: string;
  actions?: ReactNode;
  children: ReactNode;
};

/** The content of one tab: what it shows and its actions on one row, then its blocks. */
export function Panel({ heading, actions, children }: PanelProps) {
  return (
    <div className="flex flex-col gap-5">
      {(heading || actions) && (
        <div className="flex flex-wrap items-center gap-2">
          {heading && <h2 className="font-semibold text-lg tabular-nums">{heading}</h2>}
          {actions && (
            <div className="ms-auto flex flex-wrap items-center gap-2 empty:hidden max-sm:ms-0 max-sm:w-full max-sm:*:flex-1">
              {actions}
            </div>
          )}
        </div>
      )}
      {children}
    </div>
  );
}
