import { LEVEL_LABELS } from "@/shared/levels";
import { ROLE_LABELS } from "@/shared/roles";
import { formatCountOf } from "@/web/lib/format";

import type { ChapterTutor } from "../request-queries";

const SHOWN_CHAPTERS = 4;

/** Who the chosen tutor is, before the request goes to them alone for a while. */
export function TutorProfile({ tutor }: { tutor: ChapterTutor }) {
  const who = tutor.isTeacher
    ? ROLE_LABELS.teacher
    : (tutor.classCode ?? (tutor.level ? LEVEL_LABELS[tutor.level] : null));

  const hidden = tutor.otherChapters.length - SHOWN_CHAPTERS;

  return (
    <div className="flex flex-col gap-1 rounded-xl bg-muted px-4 py-3 text-sm">
      <p>
        <span className="font-medium">{tutor.name}</span>
        {who && <span className="text-muted-foreground"> · {who}</span>}
      </p>
      <p className="text-muted-foreground tabular-nums">
        {tutor.lessonCount === 0
          ? "Pas encore de séance donnée"
          : formatCountOf(tutor.lessonCount, "séance donnée", "séances données")}
      </p>
      {tutor.otherChapters.length > 0 && (
        <p className="text-muted-foreground">
          Propose aussi : {tutor.otherChapters.slice(0, SHOWN_CHAPTERS).join(", ")}
          {hidden > 0 && ` et ${formatCountOf(hidden, "autre")}`}
        </p>
      )}
    </div>
  );
}
