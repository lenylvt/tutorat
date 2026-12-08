import { ChapterLink, PersonLink } from "@/web/features/links";
import { formatCount } from "@/web/lib/format";
import { Section } from "@/web/lib/screen/section";

import type { Dashboard } from "./dashboard-query";

/** The last 30 days: the chapters asked for most and the busiest tutors. */
export function DashboardTrends({ overview }: { overview: Dashboard }) {
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <Section description="Sur les 30 derniers jours." isFlush title="Chapitres les plus demandés">
        {overview.topChapters.length === 0 && (
          <p className="px-4 py-3 text-muted-foreground">Pas encore de demande.</p>
        )}
        {overview.topChapters.map((chapter) => (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5" key={chapter.id}>
            <span className="min-w-0 truncate">
              {chapter.subjectName} · <ChapterLink id={chapter.id} title={chapter.title} />
            </span>
            <span className="text-muted-foreground tabular-nums">{formatCount(chapter.total)}</span>
          </div>
        ))}
      </Section>
      <Section
        description="Séances prévues sur les 30 derniers jours."
        isFlush
        title="Tuteurs les plus actifs"
      >
        {overview.topTutors.length === 0 && (
          <p className="px-4 py-3 text-muted-foreground">Pas encore de séance.</p>
        )}
        {overview.topTutors.map((tutor) => (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5" key={tutor.id}>
            <PersonLink id={tutor.id} name={tutor.name} />
            <span className="text-muted-foreground tabular-nums">{formatCount(tutor.total)}</span>
          </div>
        ))}
      </Section>
    </div>
  );
}
