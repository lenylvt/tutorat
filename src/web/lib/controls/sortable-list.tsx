import { GripVerticalIcon } from "@/web/lib/icons";
import { Reorder, useDragControls } from "motion/react";
import { useState } from "react";
import type { ReactNode } from "react";

import { spring } from "@/web/lib/springs";

type SortableItemProps = {
  id: string;
  label: string;
  onMove: (offset: -1 | 1) => void;
  onDrop: () => void;
  children: ReactNode;
};

function SortableItem({ id, label, onMove, onDrop, children }: SortableItemProps) {
  const controls = useDragControls();

  return (
    <Reorder.Item
      className="flex items-center gap-2 bg-card px-2 py-1.5"
      dragControls={controls}
      dragListener={false}
      layout="position"
      onDragEnd={onDrop}
      transition={spring.moderate}
      value={id}
    >
      <button
        aria-label={`Déplacer ${label} (flèches haut et bas)`}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();

            onMove(event.key === "ArrowUp" ? -1 : 1);
          }
        }}
        onPointerDown={(event) => controls.start(event)}
        type="button"
      >
        <GripVerticalIcon aria-hidden="true" className="size-4" />
      </button>
      <div className="min-w-0 flex-1">{children}</div>
    </Reorder.Item>
  );
}

type SortableListProps<Item> = {
  items: ReadonlyArray<Item>;
  itemId: (item: Item) => string;
  itemLabel: (item: Item) => string;
  renderItem: (item: Item) => ReactNode;
  /** Called once the order settles (drop, or a keyboard move), with every id in its new order. */
  onReorder: (ids: Array<string>) => void;
};

/** A list reordered by dragging its handle, or with the arrow keys on the handle. */
export function SortableList<Item>({
  items,
  itemId,
  itemLabel,
  renderItem,
  onReorder,
}: SortableListProps<Item>) {
  const byId = new Map(items.map((item) => [itemId(item), item]));
  // A string key, so a fresh array with the same ids (every refetch) does not reset the order.
  const incoming = items.map(itemId).join("\n");
  const [order, setOrder] = useState(() => items.map(itemId));
  const [syncedIncoming, setSyncedIncoming] = useState(incoming);

  // The items changed (added, removed, or the server's order arrived): adopt them during render.
  if (incoming !== syncedIncoming) {
    setSyncedIncoming(incoming);

    setOrder(incoming === "" ? [] : incoming.split("\n"));
  }

  function move(id: string, offset: -1 | 1) {
    const index = order.indexOf(id);
    const target = index + offset;

    if (index === -1 || target < 0 || target >= order.length) {
      return;
    }

    const next = [...order];
    const [moved] = next.splice(index, 1);

    if (moved !== undefined) {
      next.splice(target, 0, moved);

      setOrder(next);

      onReorder(next);
    }
  }

  return (
    <Reorder.Group
      as="ul"
      axis="y"
      className="flex flex-col divide-y"
      onReorder={setOrder}
      values={order}
    >
      {order.map((id) => {
        const item = byId.get(id);

        return item === undefined ? null : (
          <SortableItem
            id={id}
            key={id}
            label={itemLabel(item)}
            onDrop={() => onReorder(order)}
            onMove={(offset) => move(id, offset)}
          >
            {renderItem(item)}
          </SortableItem>
        );
      })}
    </Reorder.Group>
  );
}
