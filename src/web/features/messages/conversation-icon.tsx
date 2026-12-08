import { CalendarIcon, LifeBuoyIcon, UserIcon, UsersRoundIcon } from "@/web/lib/icons";

import { cn } from "@/web/lib/cn";

const ICONS = {
  lesson: CalendarIcon,
  group: UsersRoundIcon,
  direct: UserIcon,
  support: LifeBuoyIcon,
};

type ConversationType = keyof typeof ICONS;

/** What a conversation is about, at a glance: a lesson, a group, one person or the team. */
export function ConversationIcon({
  type,
  className,
}: {
  type: ConversationType;
  className?: string;
}) {
  const Icon = ICONS[type];

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground",
        className,
      )}
    >
      <Icon className="size-4.5" />
    </span>
  );
}
