import { formatCount } from "@/web/lib/format";
import { Toggle } from "@/web/lib/ui/toggle";

type FilterChipsProps<Value extends string> = {
  label: string;
  /** The first option is "everything": pressing the lit chip goes back to it. */
  options: ReadonlyArray<{ value: Value; label: string; count?: number }>;
  value: Value;
  onChange: (value: Value) => void;
};

/**
 * One row of pills that narrows a list in one tap. On a narrow screen it scrolls sideways instead
 * of wrapping or turning into a menu.
 */
export function FilterChips<Value extends string>({
  label,
  options,
  value,
  onChange,
}: FilterChipsProps<Value>) {
  return (
    <div
      aria-label={label}
      // Tall enough for each pill's 44px touch area: anything shorter lets the row scroll up and down.
      className="-mx-1 -my-1.5 flex min-w-0 max-w-[calc(100%+--spacing(2))] gap-1.5 overflow-x-auto overflow-y-hidden overscroll-x-contain px-1 py-1.5 [scrollbar-width:none]"
      role="group"
    >
      {options.map((option) => (
        <Toggle
          className="rounded-full px-3 before:rounded-full data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground dark:data-pressed:bg-primary"
          key={option.value}
          onPressedChange={(isPressed) => {
            const next = isPressed ? option.value : options[0]?.value;

            if (next !== undefined) {
              onChange(next);
            }
          }}
          pressed={option.value === value}
          size="sm"
          variant="outline"
        >
          {option.label}
          {option.count !== undefined && option.count > 0 && (
            <span className="tabular-nums">{formatCount(option.count)}</span>
          )}
        </Toggle>
      ))}
    </div>
  );
}
