import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { pendingId } from "@/web/lib/pending-id";
import { toastError } from "@/web/lib/toast-error";

import { libraryQuery } from "./files-query";
import { uploadFile } from "./upload-file";
import type { UploadedFile } from "./upload-file";

type Upload = { key: string; name: string; ratio: number };

/** Sends files to the library, each with its own progress, then hands back the stored ones. */
export function useUploads(
  subjectId: string | null,
  onUploaded: (files: Array<UploadedFile>) => void,
) {
  const queryClient = useQueryClient();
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
      onUploaded(uploaded);

      await queryClient.invalidateQueries(libraryQuery);
    }
  }

  return { uploads, send };
}
