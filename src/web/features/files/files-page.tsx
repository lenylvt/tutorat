import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderIcon, Trash2Icon } from "@/web/lib/icons";

import { canTutor } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { LessonLink } from "@/web/features/links";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { formatShortDay } from "@/web/lib/format";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { Segmented } from "@/web/lib/controls/segmented";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { toastError } from "@/web/lib/toast-error";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/web/lib/ui/alert-dialog";
import { Button } from "@/web/lib/ui/button";

import { FileRow } from "./file-row";
import { libraryQuery } from "./files-query";
import type { FilesSearch } from "./files-search";
import type { LibraryFile } from "./files-query";
import { RenameFileDialog } from "./rename-file-dialog";
import { UploadButton } from "./upload-button";

const VIEWS = [
  { value: "matiere", label: "Par matière" },
  { value: "seance", label: "Par séance" },
] as const;

function DeleteFile({ file }: { file: LibraryFile }) {
  const queryClient = useQueryClient();

  const remove = useMutation({
    mutationFn: async () => call(api.api.files[":id"].$delete({ param: { id: file.id } })),
    onMutate: async () => {
      await queryClient.cancelQueries(libraryQuery);

      const previous = queryClient.getQueryData(libraryQuery.queryKey);

      queryClient.setQueryData(libraryQuery.queryKey, (current) =>
        current?.filter((candidate) => candidate.id !== file.id),
      );

      return { previous };
    },
    onError: (error, _input, context) => {
      queryClient.setQueryData(libraryQuery.queryKey, context?.previous);

      toastError(error, () => remove.mutate());
    },
    onSettled: async () => queryClient.invalidateQueries(libraryQuery),
  });

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button aria-label={`Supprimer ${file.name}`} size="icon" variant="ghost" />}
      >
        <Trash2Icon aria-hidden="true" />
      </AlertDialogTrigger>
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>Supprimer « {file.name} » ?</AlertDialogTitle>
          <AlertDialogDescription>
            Il disparaît aussi des séances et des messages où il est joint. C’est définitif.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="ghost" />}>Garder</AlertDialogClose>
          <AlertDialogClose
            onClick={() => remove.mutate()}
            render={<Button variant="destructive" />}
          >
            Supprimer le fichier
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}

function groupFiles(files: ReadonlyArray<LibraryFile>, view: "subject" | "lesson") {
  const groups = new Map<
    string,
    { title: string; lessonId: string | null; files: Array<LibraryFile> }
  >();

  for (const file of files) {
    const key = view === "subject" ? (file.subjectName ?? "") : (file.lesson?.id ?? "");

    const title =
      view === "subject"
        ? (file.subjectName ?? "Sans matière")
        : file.lesson
          ? `Séance du ${formatShortDay(file.lesson.date)}`
          : "Hors séance";

    const group = groups.get(key) ?? {
      title,
      lessonId: view === "lesson" ? (file.lesson?.id ?? null) : null,
      files: [],
    };

    group.files.push(file);

    groups.set(key, group);
  }

  return [...groups.values()];
}

type FilesPageProps = {
  search: FilesSearch;
  onSearchChange: (search: FilesSearch) => void;
};

/** Every file I own or that was shared with me, by subject or by lesson. */
export function FilesPage({ search, onSearchChange }: FilesPageProps) {
  const viewer = useViewer();
  const library = useQuery(libraryQuery);
  const view = search.ranger ?? "matiere";
  const title = canTutor(viewer.roles) ? "Bibliothèque" : "Fichiers";

  return (
    <Page actions={<UploadButton />} title={title}>
      <Segmented
        label="Ranger"
        onChange={(ranger) => onSearchChange({ ranger })}
        options={VIEWS}
        value={view}
      />
      {library.isPending && <LoadingRows count={5} />}
      {library.isError && (
        <ErrorState error={library.error} onRetry={() => void library.refetch()} />
      )}
      {library.data?.length === 0 && (
        <EmptyState
          description="Les fichiers de vos séances arrivent ici. Vous pouvez aussi importer les vôtres."
          icon={FolderIcon}
          title="Aucun fichier"
        />
      )}
      {library.data &&
        groupFiles(library.data, view === "seance" ? "lesson" : "subject").map((group) => (
          <Section
            action={
              group.lessonId ? (
                <LessonLink id={group.lessonId}>Voir la séance</LessonLink>
              ) : undefined
            }
            isFlush
            key={group.title}
            title={group.title}
          >
            {group.files.map((file) => (
              <div className="px-4" key={file.id}>
                <FileRow
                  action={
                    file.isMine ? (
                      <span className="flex">
                        <RenameFileDialog file={file} />
                        <DeleteFile file={file} />
                      </span>
                    ) : undefined
                  }
                  file={file}
                />
              </div>
            ))}
          </Section>
        ))}
    </Page>
  );
}
