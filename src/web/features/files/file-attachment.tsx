import { FileRow } from "./file-row";
import { FileThumbnail } from "./file-thumbnail";
import { isPreviewable } from "./is-previewable";

/** A file attached to a message: a photo shows in place, anything else as a row on its own card. */
export function FileAttachment({
  file,
}: {
  file: { id: string; name: string; contentType: string; size: number };
}) {
  if (isPreviewable(file.contentType)) {
    return <FileThumbnail file={file} />;
  }

  return (
    <div className="rounded-xl bg-background px-2.5 text-foreground">
      <FileRow file={file} />
    </div>
  );
}
