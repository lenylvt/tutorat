import { useMatch } from "@tanstack/react-router";
import { MenuIcon } from "@/web/lib/icons";
import { useState } from "react";

import { Button } from "@/web/lib/ui/button";
import {
  Drawer,
  DrawerHeader,
  DrawerPanel,
  DrawerPopup,
  DrawerTitle,
  DrawerTrigger,
} from "@/web/lib/ui/drawer";

import { NavList } from "./nav-list";

/** The single round button at the bottom centre, opening every destination in a sheet (phones only). */
export function NavDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  // A chat has its own back button and a composer where this button would sit.
  const chat = useMatch({ from: "/_app/messages/$conversationId", shouldThrow: false });

  if (chat) {
    return null;
  }

  return (
    <Drawer onOpenChange={setIsOpen} open={isOpen}>
      <DrawerTrigger
        render={
          <Button
            aria-label="Ouvrir la navigation"
            // Dark mode: a raised dark surface, not a white disc glaring over the page.
            className="fixed bottom-[calc(env(safe-area-inset-bottom)+--spacing(4))] left-1/2 z-40 size-14 -translate-x-1/2 rounded-full shadow-lg lg:hidden dark:border-border dark:bg-popover dark:text-foreground dark:shadow-black/48 dark:hover:bg-popover dark:data-pressed:bg-popover"
            size="icon-lg"
          />
        }
      >
        <MenuIcon aria-hidden="true" className="size-5" />
      </DrawerTrigger>
      <DrawerPopup>
        <DrawerHeader>
          <DrawerTitle>Aller à</DrawerTitle>
        </DrawerHeader>
        <DrawerPanel className="pb-[max(--spacing(4),env(safe-area-inset-bottom))]">
          <NavList
            density="touch"
            onNavigate={() => {
              setIsOpen(false);
            }}
          />
        </DrawerPanel>
      </DrawerPopup>
    </Drawer>
  );
}
