import { UploadIcon } from "@/web/lib/icons";
import { useRef } from "react";

import { Button } from "@/web/lib/ui/button";
import { Progress } from "@/web/lib/ui/progress";

import type { UploadedFile } from "./upload-file";
import { useUploads } from "./use-uploads";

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
  const inputRef = useRef<HTMLInputElement>(null);
  const { uploads, send } = useUploads(subjectId, (uploaded) => onUploaded?.(uploaded));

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
