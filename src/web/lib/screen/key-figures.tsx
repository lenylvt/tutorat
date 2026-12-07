import { formatCount } from "@/web/lib/format";

type KeyFigure = { label: string; value: number };

/** The few numbers to check first, before opening a tab. */
export function KeyFigures({ figures }: { figures: ReadonlyArray<KeyFigure> }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {figures.map((figure) => (
        <div className="flex flex-col rounded-xl border bg-card px-4 py-3" key={figure.label}>
          <dt className="text-muted-foreground text-sm">{figure.label}</dt>
          <dd className="font-semibold text-2xl tabular-nums">{formatCount(figure.value)}</dd>
        </div>
      ))}
    </dl>
  );
}
