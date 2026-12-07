import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

// Below this many rows the list renders whole: virtualizing would only add work.
const VIRTUAL_FROM = 100;

type VirtualRowsProps<Row> = {
  rows: ReadonlyArray<Row>;
  rowKey: (row: Row) => string;
  renderRow: (row: Row) => ReactNode;
  estimateHeight?: number;
  className?: string;
};

/** A long list that renders only the rows on screen, scrolling with the page. */
export function VirtualRows<Row>({
  rows,
  rowKey,
  renderRow,
  estimateHeight = 64,
  className,
}: VirtualRowsProps<Row>) {
  const listRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);

  // oxlint-disable-next-line react/incompatible-library -- TanStack Virtual hands back fresh functions each render; this list is meant to re-render with it.
  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => estimateHeight,
    overscan: 8,
    scrollMargin: offset,
  });

  useLayoutEffect(() => {
    setOffset(listRef.current?.offsetTop ?? 0);
  }, []);

  if (rows.length < VIRTUAL_FROM) {
    return (
      <div className={className}>
        {rows.map((row) => (
          <div key={rowKey(row)}>{renderRow(row)}</div>
        ))}
      </div>
    );
  }

  return (
    <div
      className={className}
      ref={listRef}
      style={{ height: virtualizer.getTotalSize(), position: "relative" }}
    >
      {virtualizer.getVirtualItems().map((item) => {
        const row = rows[item.index];

        return row === undefined ? null : (
          <div
            className="absolute inset-x-0 top-0"
            data-index={item.index}
            key={rowKey(row)}
            ref={virtualizer.measureElement}
            style={{ transform: `translateY(${item.start - virtualizer.options.scrollMargin}px)` }}
          >
            {renderRow(row)}
          </div>
        );
      })}
    </div>
  );
}
