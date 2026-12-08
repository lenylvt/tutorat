// Types every browser draws in an <img>; HEIC only shows in Safari, so it keeps the plain row.
const PREVIEWABLE_TYPES = new Set([
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

/** Whether a file can show as a picture in place rather than as a row. */
export function isPreviewable(contentType: string) {
  return PREVIEWABLE_TYPES.has(contentType.split(";")[0]?.trim().toLowerCase() ?? "");
}
