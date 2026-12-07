import { Switch } from "@/web/lib/ui/switch";

type SettingSwitchRowProps = {
  label: string;
  description: string;
  isOn: boolean;
  isDisabled: boolean;
  onChange: (isOn: boolean) => void;
};

export function SettingSwitchRow({
  label,
  description,
  isOn,
  isDisabled,
  onChange,
}: SettingSwitchRowProps) {
  return (
    <label className="flex min-h-11 items-center gap-3 px-4 py-3">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground text-sm">{description}</span>
      </span>
      <Switch checked={isOn} disabled={isDisabled} onCheckedChange={onChange} />
    </label>
  );
}
