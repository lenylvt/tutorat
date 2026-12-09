import type { IconComponent } from "@/web/lib/icons";
import { Radio, RadioGroup } from "@/web/lib/ui/radio-group";

export type ChoiceCard<Value extends string> = {
  value: Value;
  icon: IconComponent;
  title: string;
  description?: string;
};

type ChoiceCardsProps<Value extends string> = {
  label: string;
  options: ReadonlyArray<ChoiceCard<Value>>;
  value: Value | null;
  onChange: (value: Value) => void;
};

/** One choice among two or three that decides the rest of a form: cards whose whole surface is the radio's label. */
export function ChoiceCards<Value extends string>({
  label,
  options,
  value,
  onChange,
}: ChoiceCardsProps<Value>) {
  return (
    <RadioGroup
      aria-label={label}
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      onValueChange={(next) => {
        const option = options.find((candidate) => candidate.value === next);

        if (option) {
          onChange(option.value);
        }
      }}
      value={value}
    >
      {options.map((option) => (
        <label
          className="flex cursor-pointer gap-3 rounded-2xl border bg-background p-4 transition-colors hover:bg-hover has-data-checked:border-primary has-data-checked:bg-hover has-focus-visible:ring-2 has-focus-visible:ring-ring"
          key={option.value}
        >
          <option.icon
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-muted-foreground"
          />
          <span className="flex flex-1 flex-col gap-1">
            <span className="font-medium">{option.title}</span>
            {option.description && (
              <span className="text-muted-foreground text-sm">{option.description}</span>
            )}
          </span>
          <Radio className="mt-0.5" value={option.value} />
        </label>
      ))}
    </RadioGroup>
  );
}
