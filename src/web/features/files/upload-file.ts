import { MAX_FILE_BYTES } from "@/shared/files";
import { actForHeaders } from "@/web/lib/act-for-target";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

export type UploadedFile = { id: string; name: string; contentType: string; size: number };

/**
 * Registers the file, sends its bytes straight to storage (a signed R2 address when one is set up),
 * then confirms it. 500 MB never pass through the app's own server.
 */
export async function uploadFile(
  file: File,
  subjectId: string | null,
  onProgress?: (ratio: number) => void,
) {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`« ${file.name} » dépasse 500 Mo.`);
  }

  const { id, uploadUrl } = await call(
    api.api.files.$post({
      json: {
        name: file.name,
        contentType: file.type || "application/octet-stream",
        size: file.size,
        subjectId,
      },
    }),
  );

  // XMLHttpRequest, not fetch: it is the only way to follow upload progress.
  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();

    request.open("PUT", uploadUrl);

    request.setRequestHeader("Content-Type", file.type || "application/octet-stream");

    // Our own upload route runs as the person the team acts for; a signed storage URL needs nothing.
    if (uploadUrl.startsWith("/api/")) {
      for (const [name, value] of Object.entries(actForHeaders())) {
        request.setRequestHeader(name, value);
      }
    }

    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        onProgress?.(event.loaded / event.total);
      }
    });

    request.addEventListener("load", () => {
      if (request.status >= 200 && request.status < 300) {
        resolve();
      } else {
        reject(new Error(`L’envoi de « ${file.name} » a échoué.`));
      }
    });

    request.addEventListener("error", () =>
      reject(new Error(`L’envoi de « ${file.name} » a échoué.`)),
    );

    request.send(file);
  });

  const uploaded: UploadedFile = await call(api.api.files[":id"].complete.$post({ param: { id } }));

  return uploaded;
}
