import { SearchIcon } from "lucide-react";

import { InputGroup, InputGroupAddon, InputGroupInput } from "@/web/lib/ui/input-group";

type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
};

/** The filter box above a list: filters as you type. */
export function SearchInput({ value, onChange, label, className }: SearchInputProps) {
  return (
    <InputGroup className={className}>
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
