import { SummaryList } from "@/web/lib/screen/summary-list";
import { Field, FieldLabel } from "@/web/lib/ui/field";
import { Textarea } from "@/web/lib/ui/textarea";

type ReviewStepProps = {
  summary: ReadonlyArray<{ label: string; value: string }>;
  description: string;
  onDescriptionChange: (description: string) => void;
};

/** The last step, like a help request's: everything read back, then the optional message. */
export function ReviewStep({ summary, description, onDescriptionChange }: ReviewStepProps) {
  return (
    <div className="flex flex-col gap-5">
      <SummaryList rows={summary} />
      <Field>
        <FieldLabel>Message (facultatif)</FieldLabel>
        <Textarea
          maxLength={300}
          onChange={(event) => onDescriptionChange(event.target.value)}
          placeholder="Ce qu’on fera, ce qu’il faut apporter…"
          rows={3}
          value={description}
        />
      </Field>
    </div>
  );
}
