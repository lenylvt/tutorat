import { REACTION_LOOKS } from "@/shared/reactions";
import type { Reaction } from "@/shared/reactions";
import { cn } from "@/web/lib/cn";
import { formatCountOf } from "@/web/lib/format";
import { Toggle } from "@/web/lib/ui/toggle";

import type { ChatMessage } from "../../message-queries";

type ReactionBarProps = {
  reactions: ChatMessage["reactions"];
  isMine: boolean;
  /** Absent when the reader may not react here: the counts then only show. */
  onReact?: (reaction: Reaction, isOn: boolean) => void;
};

/** The reactions a message got, under it: tapping one gives it or takes it back. */
export function ReactionBar({ reactions, isMine, onReact }: ReactionBarProps) {
  if (reactions.length === 0) {
    return null;
  }

  return (
    <ul
      aria-label="Réactions"
      className={cn("flex flex-wrap gap-1 px-1", isMine ? "justify-end" : "justify-start")}
    >
      {reactions.map(({ reaction, count, isMine: isGiven }) => {
        const { emoji, label } = REACTION_LOOKS[reaction];
        const description = `${label} : ${formatCountOf(count, "personne", "personnes")}`;

        return (
          <li key={reaction}>
            {onReact ? (
              <Toggle
                aria-label={description}
                className="h-7 gap-1 rounded-full px-2 sm:h-6"
                onPressedChange={(isOn) => onReact(reaction, isOn)}
                pressed={isGiven}
                size="sm"
                variant="outline"
              >
                <span aria-hidden="true">{emoji}</span>
                <span className="text-xs tabular-nums">{count}</span>
              </Toggle>
            ) : (
              <span
                className="inline-flex h-6 items-center gap-1 rounded-full border px-2"
                title={description}
              >
                <span aria-hidden="true">{emoji}</span>
                <span aria-hidden="true" className="text-xs tabular-nums">
                  {count}
                </span>
                <span className="sr-only">{description}</span>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
