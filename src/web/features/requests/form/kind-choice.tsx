import type { RequestKind } from "@/shared/requests";
import { ChoiceCards } from "@/web/lib/controls/choice-cards";
import type { ChoiceCard } from "@/web/lib/controls/choice-cards";
import { CalendarIcon, MessageCircleQuestionIcon } from "@/web/lib/icons";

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
] satisfies ReadonlyArray<ChoiceCard<RequestKind>>;

type KindChoiceProps = { value: RequestKind; onChange: (kind: RequestKind) => void };

/** The first choice of the form: a lesson or a chat question. */
export function KindChoice({ value, onChange }: KindChoiceProps) {
  return <ChoiceCards label="Type d’aide" onChange={onChange} options={KINDS} value={value} />;
}
