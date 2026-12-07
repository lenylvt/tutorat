import { formatCount } from "@/web/lib/format";

// A count, or a short text when the figure is a name or a date.
type KeyFigure = { label: string; value: number | string };

/** The few numbers to check first, before opening a tab. */
export function KeyFigures({ figures }: { figures: ReadonlyArray<KeyFigure> }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {figures.map((figure) => (
        <div className="flex flex-col rounded-xl border bg-card px-4 py-3" key={figure.label}>
          <dt className="text-muted-foreground text-sm">{figure.label}</dt>
          <dd className="truncate font-semibold text-2xl tabular-nums" title={String(figure.value)}>
            {typeof figure.value === "number" ? formatCount(figure.value) : figure.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
