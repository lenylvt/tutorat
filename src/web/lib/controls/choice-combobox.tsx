import { useRef } from "react";

import { cn } from "@/web/lib/cn";

import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
} from "@/web/lib/ui/combobox";

type ChoiceOption<Value extends string> = {
  value: Value;
  label: string;
  /** A short fact shown at the end of the row, such as "Déjà vu en séance". */
  hint?: string;
};

type ChoiceComboboxProps<Value extends string> = {
  value: Value | null;
  options: ReadonlyArray<ChoiceOption<Value>>;
  onChange: (value: Value) => void;
  placeholder: string;
  ariaLabel?: string;
  className?: string;
  isDisabled?: boolean;
};

/** ChoiceSelect's twin for long lists of names (classes, subjects, chapters, tutors, rooms): type to narrow, then pick. */
export function ChoiceCombobox<Value extends string>(props: ChoiceComboboxProps<Value>) {
  const { value, options, onChange, placeholder, ariaLabel, className, isDisabled } = props;
  const selected = options.find((option) => option.value === value) ?? null;
  // Set on focus so the mouseup of the same click does not drop the selection to a caret.
  const isFocusing = useRef(false);

  // The class sizes the whole field, as on ChoiceSelect's trigger: on the input alone, the group
  // around it kept its full width, so in a filter row it dropped below the search box.
  return (
    <div className={cn("w-full min-w-0", className)}>
      <Combobox<ChoiceOption<Value>>
        disabled={isDisabled}
        isItemEqualToValue={(item, current) => item.value === current.value}
        items={options}
        onValueChange={(next) => {
          if (next) {
            onChange(next.value);
          }
        }}
        value={selected}
      >
        <ComboboxInput
          aria-label={ariaLabel}
          // The current choice is selected on entry, so typing replaces it instead of adding to it.
          onFocus={(event) => {
            isFocusing.current = true;

            event.currentTarget.select();
          }}
          onBlur={() => {
            isFocusing.current = false;
          }}
          onMouseUp={(event) => {
            if (isFocusing.current) {
              isFocusing.current = false;

              event.preventDefault();
            }
          }}
          placeholder={placeholder}
        />
        <ComboboxPopup>
          <ComboboxEmpty>Aucun choix ne correspond.</ComboboxEmpty>
          <ComboboxList>
            {(option: ChoiceOption<Value>) => (
              <ComboboxItem key={option.value} value={option}>
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate">{option.label}</span>
                  {option.hint && (
                    <span className="ms-auto shrink-0 text-muted-foreground text-sm">
                      {option.hint}
                    </span>
                  )}
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxPopup>
      </Combobox>
    </div>
  );
}
