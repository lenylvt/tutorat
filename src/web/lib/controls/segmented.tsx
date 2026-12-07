import { RadioGroupPrimitive, RadioPrimitive } from "@/web/lib/ui/radio-group";
import { SegmentedControl, SegmentedControlItem } from "@/web/lib/ui/segmented-control";

type SegmentedProps<Value extends string> = {
  label: string;
  value: Value;
  options: ReadonlyArray<{ value: Value; label: string }>;
  onChange: (value: Value) => void;
  className?: string;
};

/** One choice among a few, shown side by side (coss segmented control over a radio group). */
export function Segmented<Value extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: SegmentedProps<Value>) {
  return (
    <SegmentedControl
      className={className}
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
  );
}
