import { FileRow } from "@/web/features/files";
import { PersonLink } from "@/web/features/links";
import { Section } from "@/web/lib/screen/section";

import type { LessonDetail } from "./lesson-queries";

/** What the students wrote or attached when they asked for the lesson, so the tutor comes ready. */
export function LessonAsks({ asks }: { asks: LessonDetail["asks"] }) {
  if (asks.length === 0) {
    return null;
  }

  return (
    <Section description="Écrit au moment de la demande." title="Ce que les élèves demandent">
      <ul className="flex flex-col divide-y rounded-xl border">
        {asks.map((ask) => (
          <li className="flex flex-col gap-1 px-4 py-3" key={ask.id}>
            <span className="font-medium">
              <PersonLink id={ask.studentId} name={ask.studentName} />
            </span>
            {ask.message && (
              <p className="whitespace-pre-wrap text-muted-foreground text-sm">{ask.message}</p>
            )}
            {ask.files.map((file) => (
              <FileRow file={file} key={file.id} />
            ))}
          </li>
        ))}
      </ul>
    </Section>
  );
}
