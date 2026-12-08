import { fileUrl } from "./files-query";

/**
 * A photo shown in place, cropped to a fixed square so the thread never jumps when it loads.
 * A tap opens it whole.
 */
export function FileThumbnail({ file }: { file: { id: string; name: string } }) {
  return (
    <a
      className="block size-40 overflow-hidden rounded-xl bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
      href={fileUrl(file.id)}
      rel="noreferrer"
      target="_blank"
    >
      <img
        alt={file.name}
        className="size-full object-cover"
        decoding="async"
        loading="lazy"
        src={fileUrl(file.id)}
      />
    </a>
  );
}
