import { SummaryList } from "@/web/lib/screen/summary-list";
import { Field, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";

type ReviewStepProps = {
  summary: ReadonlyArray<{ label: string; value: string }>;
  name: string;
  error: string | undefined;
  onNameChange: (name: string) => void;
};

/** The last step: everything read back, and the group's name, filled in from its subject. */
export function ReviewStep({ summary, name, error, onNameChange }: ReviewStepProps) {
  return (
    <div className="flex flex-col gap-5">
      <SummaryList rows={summary} />
      <Field invalid={error !== undefined}>
        <FieldLabel>Nom du groupe</FieldLabel>
        <Input
          className="pointer-coarse:text-[16px]"
          maxLength={60}
          onChange={(event) => onNameChange(event.target.value)}
          value={name}
        />
        {error && <FieldError match>{error}</FieldError>}
      </Field>
    </div>
  );
}
