import { Switch } from "@/web/lib/ui/switch";

type ActiveSwitchProps = {
  label: string;
  isActive: boolean;
  isDisabled: boolean;
  onChange: (active: boolean) => void;
};

/** Hides an item from new requests without losing its history. */
export function ActiveSwitch({ label, isActive, isDisabled, onChange }: ActiveSwitchProps) {
  return (
    <label className="flex min-h-11 shrink-0 items-center gap-2 text-muted-foreground text-sm">
      <span className="max-sm:sr-only">{isActive ? "Visible" : "Masqué"}</span>
      <Switch
        aria-label={`${label} visible`}
        checked={isActive}
        disabled={isDisabled}
        onCheckedChange={onChange}
      />
    </label>
  );
}
