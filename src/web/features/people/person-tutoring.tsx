import { Link } from "@tanstack/react-router";

import { LEVEL_LABELS } from "@/shared/levels";
import { Section } from "@/web/lib/screen/section";

import type { PersonFile } from "./people-queries";
import { Nothing } from "./nothing";
import { PersonAvailability } from "./person-availability";

/** What a tutor offers: the chapters they master, by subject, and when they are free. */
export function PersonTutoring({ file }: { file: PersonFile }) {
  const subjects = new Map<string, PersonFile["chapters"]>();

  for (const chapter of file.chapters) {
    subjects.set(chapter.subjectName, [...(subjects.get(chapter.subjectName) ?? []), chapter]);
  }

  return (
    <div className="flex flex-col gap-5">
      <Section
        description="Les cases colorées sont les heures où le tuteur peut donner une séance."
        title="Dispos"
      >
        <PersonAvailability slots={file.availabilities} />
      </Section>
      <Section isFlush title={`Chapitres maîtrisés (${file.chapters.length})`}>
        {file.chapters.length === 0 && <Nothing>Aucun chapitre déclaré.</Nothing>}
        {[...subjects].map(([subjectName, chapters]) => (
          <div className="flex flex-col gap-1 px-4 py-3" key={subjectName}>
            <h3 className="font-medium">{subjectName}</h3>
            <ul className="flex flex-col">
              {chapters.map((chapter) => (
                <li className="flex items-baseline gap-2" key={chapter.id}>
                  <Link
                    className="min-w-0 truncate underline-offset-4 hover:underline"
                    params={{ chapterId: chapter.id }}
                    title={chapter.title}
                    to="/equipe/chapitres/$chapterId"
                  >
                    {chapter.title}
                  </Link>
                  <span className="shrink-0 text-muted-foreground text-sm">
                    {LEVEL_LABELS[chapter.level]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Section>
    </div>
  );
}
