type SummaryListProps = {
  /** Each answer given so far, as "Chapitre" → "Fonctions". */
  rows: ReadonlyArray<{ label: string; value: string }>;
};

/** What a step-by-step form holds so far, read back above its last step. */
export function SummaryList({ rows }: SummaryListProps) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl bg-muted px-4 py-3">
      {rows.map((row) => (
        <div className="contents" key={row.label}>
          <dt className="text-muted-foreground">{row.label}</dt>
          <dd className="min-w-0 break-words tabular-nums">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
