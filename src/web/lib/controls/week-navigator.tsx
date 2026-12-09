import { ChevronLeftIcon, ChevronRightIcon } from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";
import { Group, GroupSeparator, GroupText } from "@/web/lib/ui/group";

type WeekNavigatorProps = {
  /** The Mondays that can be shown, in order. */
  weeks: ReadonlyArray<string>;
  value: string;
  onChange: (monday: string) => void;
  /** What the week reads as: "Semaine A · du lun. 9 déc.". */
  label: string;
};

/**
 * One week at a time, between arrows to the week before and after: the week counterpart of the
 * team's day navigator. Full width on a phone, the label shrinking before anything leaves the screen.
 */
export function WeekNavigator({ weeks, value, onChange, label }: WeekNavigatorProps) {
  const index = weeks.indexOf(value);
  const previous = weeks[index - 1];
  const next = weeks[index + 1];

  return (
    <Group aria-label="Semaine affichée" className="max-sm:w-full">
      <Button
        aria-label="Semaine précédente"
        disabled={previous === undefined}
        onClick={() => previous && onChange(previous)}
        size="icon"
        variant="outline"
      >
        <ChevronLeftIcon aria-hidden="true" />
      </Button>
      <GroupSeparator />
      <GroupText
        aria-live="polite"
        className="min-w-0 flex-1 justify-center font-medium text-foreground tabular-nums sm:min-w-56"
      >
        <span className="truncate">{label}</span>
      </GroupText>
      <GroupSeparator />
      <Button
        aria-label="Semaine suivante"
        disabled={next === undefined}
        onClick={() => next && onChange(next)}
        size="icon"
        variant="outline"
      >
        <ChevronRightIcon aria-hidden="true" />
      </Button>
    </Group>
  );
}
