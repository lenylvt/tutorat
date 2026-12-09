import type { ReactNode } from "react";

import type { RequestKind } from "@/shared/requests";
import { SummaryList } from "@/web/lib/screen/summary-list";
import { Field, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Textarea } from "@/web/lib/ui/textarea";

type MessageStepProps = {
  kind: RequestKind;
  /** What the lesson request holds so far, shown above its optional message. */
  summary: { chapterTitle: string; slotCount: number } | null;
  value: string;
  error: string | undefined;
  onChange: (message: string) => void;
  onBlur: () => void;
  attachments: ReactNode;
};

/** The last step: the lesson request's optional message, or the chat question itself. */
export function MessageStep({
  kind,
  summary,
  value,
  error,
  onChange,
  onBlur,
  attachments,
}: MessageStepProps) {
  const isQuestion = kind === "chat";

  return (
    <div className="flex flex-col gap-5">
      {summary && (
        <SummaryList
          rows={[
            { label: "Chapitre", value: summary.chapterTitle },
            { label: "Créneaux", value: String(summary.slotCount) },
          ]}
        />
      )}
      <Field invalid={error !== undefined}>
        <FieldLabel>{isQuestion ? "Votre question" : "Message (facultatif)"}</FieldLabel>
        <Textarea
          maxLength={1000}
          onBlur={onBlur}
          onChange={(event) => onChange(event.target.value)}
          placeholder={
            isQuestion
              ? "Par exemple : je ne comprends pas pourquoi on dérive le produit comme ça, exercice 12 page 84."
              : "Ce qui bloque, l’exercice, la date du contrôle…"
          }
          rows={isQuestion ? 5 : 3}
          value={value}
        />
        {error && <FieldError match>{error}</FieldError>}
      </Field>
      {attachments}
    </div>
  );
}
