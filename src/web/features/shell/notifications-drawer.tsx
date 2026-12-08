import { useQuery } from "@tanstack/react-query";
import { BellIcon, BellOffIcon } from "@/web/lib/icons";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { cn } from "@/web/lib/cn";
import { formatAgo, formatCount } from "@/web/lib/format";
import { ErrorState, EmptyState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";
import {
  Drawer,
  DrawerHeader,
  DrawerPanel,
  DrawerPopup,
  DrawerTitle,
  DrawerTrigger,
} from "@/web/lib/ui/drawer";

import { notificationsQuery, useMarkNotificationsRead } from "./notifications-query";

export function NotificationsDrawer() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const notifications = useQuery(notificationsQuery);
  const markRead = useMarkNotificationsRead();

  const unreadCount =
    notifications.data?.filter((notification) => notification.readAt === null).length ?? 0;

  // The installed app shows the count on its home-screen icon too.
  useEffect(() => {
    if (!("setAppBadge" in navigator)) {
      return;
    }

    const update = unreadCount > 0 ? navigator.setAppBadge(unreadCount) : navigator.clearAppBadge();

    update.catch((error: unknown) => {
      console.warn("App badge unavailable.", error);
    });
  }, [unreadCount]);

  const label =
    unreadCount > 0 ? `Notifications, ${formatCount(unreadCount)} non lues` : "Notifications";

  return (
    <Drawer
      onOpenChange={(open) => {
        setIsOpen(open);

        if (!open && unreadCount > 0) {
          markRead.mutate();
        }
      }}
      open={isOpen}
    >
      <DrawerTrigger
        render={<Button aria-label={label} className="relative" size="icon" variant="ghost" />}
      >
        <BellIcon aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute end-1.5 top-1.5 size-2 rounded-full bg-destructive ring-2 ring-muted-solid"
          />
        )}
      </DrawerTrigger>
      <DrawerPopup>
        <DrawerHeader>
          <DrawerTitle>Notifications</DrawerTitle>
        </DrawerHeader>
        <DrawerPanel className="pb-[max(--spacing(4),env(safe-area-inset-bottom))]">
          {notifications.isPending && <LoadingRows />}
          {notifications.isError && (
            <ErrorState error={notifications.error} onRetry={() => void notifications.refetch()} />
          )}
          {notifications.data?.length === 0 && (
            <EmptyState
              description="Vos séances, demandes et messages apparaîtront ici."
              icon={BellOffIcon}
              title="Rien pour l’instant"
            />
          )}
          <ul className="flex flex-col gap-1">
            {notifications.data?.map((notification) => (
              <li key={notification.id}>
                <button
                  className={cn(
                    "flex w-full flex-col gap-0.5 rounded-lg px-3 py-2.5 text-start transition-colors hover:bg-black/4 dark:hover:bg-white/6",
                    notification.readAt === null && "bg-muted",
                  )}
                  disabled={notification.link === null}
                  onClick={() => {
                    if (notification.link) {
                      setIsOpen(false);

                      // Team links carry the open tab in their query string, so they go in whole as an href.
                      void navigate({ href: notification.link });
                    }
                  }}
                  type="button"
                >
                  <span className="font-medium">{notification.title}</span>
                  <span className="text-muted-foreground text-sm">{notification.body}</span>
                  <span className="text-muted-foreground text-xs">
                    {formatAgo(notification.createdAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </DrawerPanel>
      </DrawerPopup>
    </Drawer>
  );
}
