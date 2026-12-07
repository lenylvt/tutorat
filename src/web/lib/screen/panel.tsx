import type { ReactNode } from "react";

type PanelProps = { description?: string; actions?: ReactNode; children: ReactNode };

/** The content of one tab: a line saying what it holds, its actions, then its blocks. */
export function Panel({ description, actions, children }: PanelProps) {
  return (
    <div className="flex flex-col gap-5">
      {(description || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {description && <p className="min-w-0 text-muted-foreground">{description}</p>}
          {actions && <div className="ms-auto flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
