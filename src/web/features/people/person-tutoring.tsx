import { Link } from "@tanstack/react-router";
import { PencilIcon } from "@/web/lib/icons";
import { useState } from "react";

import { LEVEL_LABELS } from "@/shared/levels";
import { AvailabilityGrid, ChapterPicker } from "@/web/features/tutor-offer";
import { Section } from "@/web/lib/screen/section";
import { Button } from "@/web/lib/ui/button";

import type { PersonFile } from "./people-queries";
import { Nothing } from "./nothing";
import { PersonAvailability } from "./person-availability";
import { useSavePersonAvailability, useSavePersonChapters } from "./use-person-offer";

function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button onClick={onClick} size="sm" variant="outline">
      <PencilIcon aria-hidden="true" />
      {label}
    </Button>
  );
}

function AvailabilityEditor({ file, onDone }: { file: PersonFile; onDone: () => void }) {
  const [slots, setSlots] = useState(() =>
    file.availabilities.map(({ dayOfWeek, periodNumber, week }) => ({
      dayOfWeek,
      periodNumber,
      week,
    })),
  );

  const save = useSavePersonAvailability(file.person.id);

  return (
    <div className="flex flex-col gap-4">
      <AvailabilityGrid onChange={setSlots} slots={slots} />
      <div className="flex gap-2 max-sm:*:flex-1">
        <Button
          onClick={() => {
            save.mutate(slots);

            onDone();
          }}
        >
          Enregistrer les dispos
        </Button>
        <Button onClick={onDone} variant="ghost">
          Annuler
        </Button>
      </div>
    </div>
  );
}

function ChaptersEditor({ file, onDone }: { file: PersonFile; onDone: () => void }) {
  const [selected, setSelected] = useState(
    () => new Set(file.chapters.map((chapter) => chapter.id)),
  );

  const save = useSavePersonChapters(file.person.id);

  return (
    <div className="flex flex-col gap-4 p-4">
      <ChapterPicker onChange={setSelected} selected={selected} tutorLevel={file.person.level} />
      <div className="flex gap-2 max-sm:*:flex-1">
        <Button
          onClick={() => {
            save.mutate([...selected]);

            onDone();
          }}
        >
          Enregistrer les chapitres
        </Button>
        <Button onClick={onDone} variant="ghost">
          Annuler
        </Button>
      </div>
    </div>
  );
}

/** What a tutor offers: the chapters they master, by subject, and when they are free; the team edits both. */
export function PersonTutoring({ file }: { file: PersonFile }) {
  const [editing, setEditing] = useState<"availability" | "chapters" | null>(null);
  const subjects = new Map<string, PersonFile["chapters"]>();

  for (const chapter of file.chapters) {
    subjects.set(chapter.subjectName, [...(subjects.get(chapter.subjectName) ?? []), chapter]);
  }

  return (
    <div className="flex flex-col gap-5">
      <Section
        action={
          editing !== "availability" && (
            <EditButton label="Modifier les dispos" onClick={() => setEditing("availability")} />
          )
        }
        hint="Les cases colorées sont les heures où le tuteur peut donner une séance. « A » ou « B » : cette semaine-là seulement ; « A et B » : toutes les semaines."
        title="Dispos"
      >
        {editing === "availability" ? (
          <AvailabilityEditor file={file} onDone={() => setEditing(null)} />
        ) : (
          <PersonAvailability slots={file.availabilities} />
        )}
      </Section>
      <Section
        action={
          editing !== "chapters" && (
            <EditButton label="Modifier les chapitres" onClick={() => setEditing("chapters")} />
          )
        }
        isFlush
        title={`Chapitres maîtrisés (${file.chapters.length})`}
      >
        {editing === "chapters" && <ChaptersEditor file={file} onDone={() => setEditing(null)} />}
        {editing !== "chapters" && file.chapters.length === 0 && (
          <Nothing>Aucun chapitre déclaré.</Nothing>
        )}
        {editing !== "chapters" &&
          [...subjects].map(([subjectName, chapters]) => (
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
