import { SearchIcon } from "@/web/lib/icons";

import { cn } from "@/web/lib/cn";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/web/lib/ui/input-group";

type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
};

/**
 * The filter box above a list: filters as you type. Full width on a phone; from sm one fixed width,
 * so the filters of the same row sit beside it.
 */
export function SearchInput({ value, onChange, label, className }: SearchInputProps) {
  return (
    <InputGroup className={cn("w-full sm:w-72", className)}>
      <InputGroupAddon>
        <SearchIcon aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
        placeholder={label}
        type="search"
        value={value}
      />
    </InputGroup>
  );
}
