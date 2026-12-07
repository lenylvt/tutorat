import { Toggle } from "@/web/lib/ui/toggle";

type ChipFilterProps<Value extends string> = {
  label: string;
  options: ReadonlyArray<{ value: Value; label: string }>;
  value: Array<Value>;
  onChange: (value: Array<Value>) => void;
};

/** Several choices at once, none meaning all: one pressed toggle per option. */
export function ChipFilter<Value extends string>({
  label,
  options,
  value,
  onChange,
}: ChipFilterProps<Value>) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-medium text-sm">{label}</legend>
      {options.length === 0 && (
        <p className="text-muted-foreground text-sm">Aucun choix pour l’instant.</p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <Toggle
            key={option.value}
            onPressedChange={(isPressed) =>
              onChange(
                isPressed
                  ? [...value, option.value]
                  : value.filter((item) => item !== option.value),
              )
            }
            pressed={value.includes(option.value)}
            size="sm"
            variant="outline"
          >
            {option.label}
          </Toggle>
        ))}
      </div>
    </fieldset>
  );
}
