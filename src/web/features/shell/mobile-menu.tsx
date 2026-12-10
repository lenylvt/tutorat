import { Dialog } from "@base-ui/react/dialog";
import { Tabs } from "@base-ui/react/tabs";
import { Link, useMatch } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useState } from "react";

import { useSession, useViewer } from "@/web/features/session";
import { MenuIcon } from "@/web/lib/icons";
import { AutoHeight } from "@/web/lib/screen/auto-height";
import { useNavTrail } from "@/web/lib/screen/nav-trail-store";
import { spring } from "@/web/lib/springs";
import { Card, CardFrame, CardFrameFooter, CardPanel } from "@/web/lib/ui/card";

import { navGroups } from "./nav-items";

/** The first group has no heading in the PC sidebar, but its tab needs a name. */
const MAIN_TAB = "Général";

const SURFACE_ID = "mobile-menu-surface";
const SURFACE_CLASS = "border bg-popover text-popover-foreground shadow-lg dark:shadow-black/48";
const BOTTOM_CLASS = "fixed bottom-[calc(env(safe-area-inset-bottom)+--spacing(4))] mx-auto";

function Destinations({ onNavigate }: { onNavigate: () => void }) {
  const viewer = useViewer();
  const { features } = useSession();
  const activeEntry = useNavTrail()?.entryTo ?? null;

  const groups = navGroups(viewer.roles, features).map((group) => ({
    name: group.label ?? MAIN_TAB,
    items: group.items,
  }));

  // Mounted at each opening, so the menu always opens on the category of the current page.
  const [tab, setTab] = useState(
    () =>
      groups.find((group) => group.items.some((item) => String(item.to) === activeEntry))?.name ??
      MAIN_TAB,
  );

  return (
    <Tabs.Root
      onValueChange={(value) => {
        setTab(String(value));
      }}
      render={<CardFrame />}
      value={tab}
    >
      <Dialog.Title className="sr-only">Navigation</Dialog.Title>
      <Card>
        <CardPanel className="max-h-[60dvh] overflow-y-auto overscroll-contain p-1">
          {/* The card resize of the step forms: the height eases from one category to the next. */}
          <AutoHeight>
            {groups.map((group) => (
              <Tabs.Panel className="p-1 outline-none" key={group.name} value={group.name}>
                <motion.nav
                  animate={{ opacity: 1 }}
                  aria-label={group.name}
                  className="flex flex-col gap-px"
                  initial={{ opacity: 0 }}
                  transition={spring.moderate}
                >
                  {group.items.map((item) => (
                    <Link
                      // The router lights a link on its own sub-paths; exact, so only the trail decides.
                      activeOptions={{ exact: true, includeSearch: false }}
                      className="group/nav flex min-h-12 items-center gap-3 rounded-lg px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-hover data-[current=true]:bg-selected data-[current=true]:font-medium"
                      data-current={String(item.to) === activeEntry}
                      key={item.to}
                      onClick={onNavigate}
                      to={item.to}
                    >
                      <item.icon
                        aria-hidden="true"
                        className="size-5 shrink-0 text-nav-icon group-data-[current=true]/nav:text-foreground"
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  ))}
                </motion.nav>
              </Tabs.Panel>
            ))}
          </AutoHeight>
        </CardPanel>
      </Card>
      {groups.length > 1 && (
        <CardFrameFooter
          className="relative overflow-x-auto p-0 [scrollbar-width:none]"
          render={<motion.div layoutScroll />}
        >
          <Tabs.List aria-label="Catégories" className="mx-auto flex w-max gap-1 p-2">
            {groups.map((group) => (
              <Tabs.Tab
                className="relative h-11 shrink-0 rounded-full px-4 text-muted-foreground text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-active:font-medium data-active:text-foreground"
                key={group.name}
                value={group.name}
              >
                {tab === group.name && (
                  <motion.span
                    className="absolute inset-0 bg-selected"
                    layoutId="mobile-menu-tab"
                    style={{ borderRadius: 22 }}
                    transition={spring.moderate}
                  />
                )}
                <span className="relative">{group.name}</span>
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </CardFrameFooter>
      )}
    </Tabs.Root>
  );
}

/** Phones and tablets: the "Menu" pill at the bottom grows into the panel of every destination. */
export function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  // A chat has its own back button and a composer where the pill would sit.
  const chat = useMatch({ from: "/_app/messages/$conversationId", shouldThrow: false });

  if (chat) {
    return null;
  }

  return (
    <Dialog.Root onOpenChange={setIsOpen} open={isOpen}>
      <Dialog.Trigger
        className={`${BOTTOM_CLASS} inset-x-0 z-40 h-12 w-32 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden`}
      >
        {/* The surface leaves the pill while the panel holds it: Motion morphs one into the other. */}
        {!isOpen && (
          <motion.span
            className={`${SURFACE_CLASS} absolute inset-0`}
            layoutId={SURFACE_ID}
            style={{ borderRadius: 24 }}
            transition={spring.moderate}
          />
        )}
        {/* Beside the surface, not inside it: text inside would be dragged along by the morph. */}
        <motion.span
          animate={{ opacity: isOpen ? 0 : 1 }}
          className="relative flex h-full items-center justify-center gap-2 font-medium text-base"
          initial={false}
          transition={isOpen ? spring.fast.exit : { ...spring.moderate, delay: 0.08 }}
        >
          <MenuIcon aria-hidden="true" className="size-5" />
          Menu
        </motion.span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/32 transition-opacity duration-200 data-starting-style:opacity-0 lg:hidden" />
        <Dialog.Popup className={`${BOTTOM_CLASS} inset-x-3 z-50 max-w-sm outline-none lg:hidden`}>
          <motion.span
            className={`${SURFACE_CLASS} absolute inset-0`}
            layoutId={SURFACE_ID}
            style={{ borderRadius: 16 }}
            transition={spring.slow}
          />
          {/* Laid out at its final place from the start: it only fades in over the growing surface. */}
          <motion.div
            animate={{ opacity: 1 }}
            className="relative"
            initial={{ opacity: 0 }}
            transition={{ ...spring.moderate, delay: 0.08 }}
          >
            <Destinations
              onNavigate={() => {
                setIsOpen(false);
              }}
            />
          </motion.div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
