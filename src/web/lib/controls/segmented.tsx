import { cn } from "@/web/lib/cn";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { useFitsInline } from "@/web/lib/hooks/use-fits-inline";
import { RadioGroupPrimitive, RadioPrimitive } from "@/web/lib/ui/radio-group";
import { SegmentedControl, SegmentedControlItem } from "@/web/lib/ui/segmented-control";

type SegmentedProps<Value extends string> = {
  label: string;
  value: Value;
  options: ReadonlyArray<{ value: Value; label: string }>;
  onChange: (value: Value) => void;
  className?: string;
};

/**
 * One choice among a few, shown side by side (coss segmented control over a radio group);
 * a menu instead when the choices do not fit the width, so none hides past the edge.
 */
export function Segmented<Value extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: SegmentedProps<Value>) {
  const { containerRef, contentRef, isFitting } = useFitsInline<HTMLDivElement, HTMLDivElement>();

  return (
    <div className={cn("min-w-0", className)} ref={containerRef}>
      {isFitting ? (
        <SegmentedControl
          className="w-max max-sm:w-full max-sm:*:flex-1"
          ref={contentRef}
          render={
            <RadioGroupPrimitive
              aria-label={label}
              onValueChange={(next) => {
                const option = options.find((candidate) => candidate.value === next);

                if (option) {
                  onChange(option.value);
                }
              }}
              value={value}
            />
          }
        >
          {options.map((option) => (
            <SegmentedControlItem
              key={option.value}
              render={<RadioPrimitive.Root value={option.value} />}
            >
              {option.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      ) : (
        <ChoiceSelect
          ariaLabel={label}
          className="w-full"
          onChange={onChange}
          options={options}
          placeholder={label}
          value={value}
        />
      )}
    </div>
  );
}
