import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ChapterPicker } from "@/web/features/tutor-offer";
import { Page } from "@/web/lib/screen/page";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";

import { tutorChaptersQuery, useSaveChapters } from "./tutor-queries";

function SubjectsEditor({ initial }: { initial: ReadonlyArray<string> }) {
  const [selected, setSelected] = useState(() => new Set(initial));
  const save = useSaveChapters();
  const isDirty = selected.size !== initial.length || initial.some((id) => !selected.has(id));

  return (
    <div className="flex flex-col gap-4">
      <ChapterPicker onChange={setSelected} selected={selected} />
      <Button
        disabled={!isDirty}
        onClick={() => {
          save.mutate([...selected], { onSuccess: () => toastSuccess("Chapitres enregistrés") });
        }}
        size="lg"
      >
        Enregistrer mes chapitres
      </Button>
      {!isDirty && (
        <p className="text-center text-muted-foreground text-sm">
          Cochez ou décochez des chapitres pour enregistrer.
        </p>
      )}
    </div>
  );
}

/** Mes matières: the chapters a tutor masters, which decide the requests they receive. */
export function SubjectsPage() {
  const chapters = useQuery(tutorChaptersQuery);

  return (
    <Page hint="Vous recevez les demandes sur les chapitres cochés." title="Mes matières">
      {chapters.isPending && <LoadingRows count={5} />}
      {chapters.isError && (
        <ErrorState error={chapters.error} onRetry={() => void chapters.refetch()} />
      )}
      {chapters.data && <SubjectsEditor initial={chapters.data} />}
    </Page>
  );
}
