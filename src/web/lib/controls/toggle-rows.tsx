import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/web/lib/cn";
import { Toggle } from "@/web/lib/ui/toggle";

/** A bordered box of rows, each a group of toggles: the look of the slot picker, for any choice. */
export function ToggleRows({ children }: { children: ReactNode }) {
  return <div className="flex flex-col divide-y rounded-xl border">{children}</div>;
}

type ToggleRowProps = {
  title: string;
  /** Shown at the end of the title line: how many are chosen in this row. */
  aside?: ReactNode;
  children: ReactNode;
};

export function ToggleRow({ title, aside, children }: ToggleRowProps) {
  return (
    <fieldset className="flex flex-col gap-2 px-4 py-3">
      <legend className="contents">
        <span className="flex items-center justify-between font-medium first-letter:uppercase">
          {title}
          {aside && (
            <span className="font-normal text-muted-foreground text-sm tabular-nums">{aside}</span>
          )}
        </span>
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** One choice of a row: outlined, filled with the accent once chosen. */
export function ChoiceToggle({ className, ...props }: ComponentProps<typeof Toggle>) {
  return (
    <Toggle
      // The outline toggle paints its own pressed fill in dark mode: a chosen one stays filled.
      className={cn(
        "tabular-nums data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground dark:data-pressed:bg-primary",
        className,
      )}
      variant="outline"
      {...props}
    />
  );
}
