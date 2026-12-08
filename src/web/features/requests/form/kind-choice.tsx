import { CalendarIcon, MessageCircleQuestionIcon } from "@/web/lib/icons";
import type { IconComponent } from "@/web/lib/icons";

import type { RequestKind } from "@/shared/requests";
import { Radio, RadioGroup } from "@/web/lib/ui/radio-group";

const KINDS = [
  {
    value: "lesson",
    icon: CalendarIcon,
    title: "Une séance",
    description:
      "Un tuteur vous aide au lycée, pendant une heure où vous êtes libres tous les deux.",
  },
  {
    value: "chat",
    icon: MessageCircleQuestionIcon,
    title: "Une question par chat",
    description: "Pour un point précis : le premier tuteur disponible vous répond par écrit.",
  },
] satisfies ReadonlyArray<{
  value: RequestKind;
  icon: IconComponent;
  title: string;
  description: string;
}>;

type KindChoiceProps = { value: RequestKind; onChange: (kind: RequestKind) => void };

/** The first choice of the form: two cards, the whole card is the radio's label. */
export function KindChoice({ value, onChange }: KindChoiceProps) {
  return (
    <RadioGroup
      aria-label="Type d’aide"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      onValueChange={(next) => {
        const kind = KINDS.find((candidate) => candidate.value === next);

        if (kind) {
          onChange(kind.value);
        }
      }}
      value={value}
    >
      {KINDS.map((kind) => (
        <label
          className="flex cursor-pointer gap-3 rounded-2xl border bg-background p-4 transition-colors hover:bg-black/4 has-data-checked:border-primary has-data-checked:bg-black/4 has-focus-visible:ring-2 has-focus-visible:ring-ring dark:hover:bg-white/6 dark:has-data-checked:bg-white/6"
          key={kind.value}
        >
          <kind.icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
          <span className="flex flex-1 flex-col gap-1">
            <span className="font-medium">{kind.title}</span>
            <span className="text-muted-foreground text-sm">{kind.description}</span>
          </span>
          <Radio className="mt-0.5" value={kind.value} />
        </label>
      ))}
    </RadioGroup>
  );
}
