// Types a browser shows without running anything. Everything else (HTML, SVG, XML…) could carry
// script that would run on the app's own origin, with the reader's session: it is downloaded.
const INLINE_TYPES = new Set([
  "application/pdf",
  "image/avif",
  "image/gif",
  "image/heic",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
]);

/** Whether a stored file opens in the browser or downloads, by the type its uploader declared. */
export function contentDisposition(contentType: string, fileName: string) {
  const type = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  const isInline = INLINE_TYPES.has(type) || /^(audio|video)\/[\w.+-]+$/u.test(type);

  return `${isInline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}
