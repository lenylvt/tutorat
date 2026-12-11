import { MoreHorizontalIcon } from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";
import { ContextMenu, ContextMenuPopup, ContextMenuTrigger } from "@/web/lib/ui/context-menu";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/web/lib/ui/menu";

import { ConversationRow } from "../conversation-row";
import type { ConversationSummary } from "../message-queries";
import { SwipeableRow } from "./swipeable-row";
import type { RowAction } from "./swipeable-row";

function ActionItems({ actions }: { actions: ReadonlyArray<RowAction> }) {
  return actions.map((action) => (
    <MenuItem
      key={action.label}
      onClick={action.onSelect}
      variant={action.isDestructive ? "destructive" : "default"}
    >
      <action.icon aria-hidden="true" />
      {action.label}
    </MenuItem>
  ));
}

/** A row with its actions: swipe on a phone, right click or the "…" button with a mouse. */
export function ConversationListItem({
  conversation,
  actions,
  isCurrent = false,
  isTeamView = false,
}: {
  conversation: ConversationSummary;
  actions: ReadonlyArray<RowAction>;
  isCurrent?: boolean;
  isTeamView?: boolean;
}) {
  const row = (
    <ConversationRow conversation={conversation} isCurrent={isCurrent} isTeamView={isTeamView} />
  );

  if (actions.length === 0) {
    return row;
  }

  return (
    <div className="group relative">
      <SwipeableRow actions={actions}>
        <ContextMenu>
          <ContextMenuTrigger className="block select-none pointer-fine:select-auto">
            {row}
          </ContextMenuTrigger>
          <ContextMenuPopup>
            <ActionItems actions={actions} />
          </ContextMenuPopup>
        </ContextMenu>
      </SwipeableRow>
      <Menu>
        <MenuTrigger
          render={
            <Button
              aria-label={`Actions pour ${conversation.title}`}
              className="absolute end-2 bottom-2 bg-popover opacity-0 focus-visible:opacity-100 group-hover:opacity-100 data-popup-open:opacity-100 pointer-coarse:sr-only"
              size="icon-xs"
              variant="outline"
            />
          }
        >
          <MoreHorizontalIcon aria-hidden="true" />
        </MenuTrigger>
        <MenuPopup align="end">
          <ActionItems actions={actions} />
        </MenuPopup>
      </Menu>
    </div>
  );
}
