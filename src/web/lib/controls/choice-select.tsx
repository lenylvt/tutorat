import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/web/lib/ui/select";

type ChoiceSelectProps<Value extends string> = {
  value: Value | null;
  options: ReadonlyArray<{ value: Value; label: string }>;
  onChange: (value: Value) => void;
  placeholder: string;
  ariaLabel?: string;
  className?: string;
  isDisabled?: boolean;
};

/** A coss Select over a plain list of options, the shape every form here needs. */
export function ChoiceSelect<Value extends string>(props: ChoiceSelectProps<Value>) {
  const { value, options, onChange, placeholder, ariaLabel, className, isDisabled } = props;

  return (
    <Select
      disabled={isDisabled}
      items={options}
      onValueChange={(next) => {
        const option = options.find((candidate) => candidate.value === next);

        if (option) {
          onChange(option.value);
        }
      }}
      value={value}
    >
      <SelectTrigger aria-label={ariaLabel} className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectPopup>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  );
}
