import { useQueryClient } from "@tanstack/react-query";
import { UploadIcon } from "lucide-react";
import { useRef, useState } from "react";
import { pendingId } from "@/web/lib/pending-id";

import { toastError } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Progress } from "@/web/lib/ui/progress";

import { libraryQuery } from "./files-query";
import { uploadFile } from "./upload-file";
import type { UploadedFile } from "./upload-file";

type Upload = { key: string; name: string; ratio: number };

type UploadButtonProps = {
  subjectId?: string | null;
  label?: string;
  accept?: string;
  onUploaded?: (files: Array<UploadedFile>) => void;
};

/** Picks one or more files and sends them, each with its own progress bar. */
export function UploadButton({
  subjectId = null,
  label = "Importer",
  accept,
  onUploaded,
}: UploadButtonProps) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploads, setUploads] = useState<Array<Upload>>([]);

  async function send(picked: Array<File>) {
    const started = picked.map((file) => ({ key: pendingId(), name: file.name, ratio: 0 }));

    setUploads((current) => [...current, ...started]);

    const results = await Promise.all(
      picked.map(async (file, index) => {
        const key = started[index]?.key;

        try {
          return await uploadFile(file, subjectId, (ratio) =>
            setUploads((current) =>
              current.map((upload) => (upload.key === key ? { ...upload, ratio } : upload)),
            ),
          );
        } catch (error) {
          toastError(error, () => void send([file]));

          return null;
        } finally {
          setUploads((current) => current.filter((upload) => upload.key !== key));
        }
      }),
    );

    const uploaded = results.filter((result) => result !== null);

    if (uploaded.length > 0) {
      onUploaded?.(uploaded);

      await queryClient.invalidateQueries(libraryQuery);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        accept={accept}
        className="sr-only"
        multiple
        onChange={(event) => {
          const picked = [...(event.target.files ?? [])];

          event.target.value = "";

          if (picked.length > 0) {
            void send(picked);
          }
        }}
        ref={inputRef}
        tabIndex={-1}
        type="file"
      />
      <Button onClick={() => inputRef.current?.click()} variant="outline">
        <UploadIcon aria-hidden="true" />
        {label}
      </Button>
      {uploads.map((upload) => (
        <div className="flex flex-col gap-1" key={upload.key}>
          <span className="truncate text-muted-foreground text-sm">{upload.name}</span>
          <Progress aria-label={`Envoi de ${upload.name}`} value={Math.round(upload.ratio * 100)} />
        </div>
      ))}
    </div>
  );
}
