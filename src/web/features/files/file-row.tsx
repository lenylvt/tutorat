import { FileIcon, FileTextIcon, ImageIcon, VideoIcon } from "@/web/lib/icons";
import type { ReactNode } from "react";

import { fileUrl } from "./files-query";
import { formatSize } from "./format-size";

function FileTypeIcon({ contentType }: { contentType: string }) {
  if (contentType.startsWith("image/")) {
    return <ImageIcon aria-hidden="true" className="size-4" />;
  }

  if (contentType.startsWith("video/")) {
    return <VideoIcon aria-hidden="true" className="size-4" />;
  }

  return contentType === "application/pdf" || contentType.startsWith("text/") ? (
    <FileTextIcon aria-hidden="true" className="size-4" />
  ) : (
    <FileIcon aria-hidden="true" className="size-4" />
  );
}

type FileRowProps = {
  file: { id: string; name: string; contentType: string; size: number };
  detail?: ReactNode;
  action?: ReactNode;
};

/** One file: opens in a new tab, with its size and what it belongs to. */
export function FileRow({ file, detail, action }: FileRowProps) {
  return (
    <div className="flex min-h-11 items-center gap-3 py-2">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
        <FileTypeIcon contentType={file.contentType} />
      </span>
      <a
        className="flex min-w-0 flex-1 flex-col"
        href={fileUrl(file.id)}
        rel="noreferrer"
        target="_blank"
      >
        <span className="truncate font-medium" title={file.name}>
          {file.name}
        </span>
        <span className="truncate text-muted-foreground text-sm">
          {formatSize(file.size)}
          {detail && <> · {detail}</>}
        </span>
      </a>
      {action}
    </div>
  );
}
