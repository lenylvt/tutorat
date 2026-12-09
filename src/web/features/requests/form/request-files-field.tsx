import { XIcon } from "@/web/lib/icons";

import { FilePicker } from "@/web/features/files";
import { Button } from "@/web/lib/ui/button";

type RequestFilesFieldProps = {
  fileIds: ReadonlyArray<string>;
  /** New uploads are filed under the request's subject in the library. */
  subjectId: string | null;
  error: string | undefined;
  onChange: (fileIds: Array<string>) => void;
};

/** A photo of the exercise, or any file, for the tutor to see before saying yes. */
export function RequestFilesField({ fileIds, subjectId, error, onChange }: RequestFilesFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 max-sm:*:flex-1">
        <FilePicker
          label="Joindre une photo de l’exercice"
          onPick={(picked) => onChange([...new Set([...fileIds, ...picked])])}
          subjectId={subjectId}
        />
        {fileIds.length > 0 && (
          <p className="flex items-center gap-1 rounded-full bg-muted py-0.5 ps-3 pe-1 text-sm">
            {fileIds.length} fichier{fileIds.length > 1 ? "s" : ""} joint
            {fileIds.length > 1 ? "s" : ""}
            <Button
              aria-label="Retirer les fichiers"
              onClick={() => onChange([])}
              size="icon-xs"
              variant="ghost"
            >
              <XIcon aria-hidden="true" />
            </Button>
          </p>
        )}
      </div>
      {error && (
        <p className="text-destructive-foreground text-sm" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
