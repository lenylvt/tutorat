import { Link } from "@tanstack/react-router";

import { LessonRow } from "@/web/features/lessons";
import { Section } from "@/web/lib/screen/section";
import { Button } from "@/web/lib/ui/button";

import type { Dashboard } from "./dashboard-query";

/** This week's lessons, with a link to every lesson. */
export function DashboardWeek({ overview }: { overview: Dashboard }) {
  return (
    <Section
      action={
        <Button
          render={<Link search={{ onglet: "seances" }} to="/equipe/activite" />}
          size="sm"
          variant="ghost"
        >
          Toutes les séances
        </Button>
      }
      isFlush
      title="Séances de la semaine"
    >
      {overview.weekLessons.length === 0 && (
        <p className="px-4 py-3 text-muted-foreground">Aucune séance cette semaine.</p>
      )}
      {overview.weekLessons.map((lesson) => (
        <LessonRow key={lesson.id} lesson={lesson} />
      ))}
    </Section>
  );
}
