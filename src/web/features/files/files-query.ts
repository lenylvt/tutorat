import { queryOptions } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchLibrary() {
  return call(api.api.files.$get());
}

/** My files and those shared with me in lessons and groups. */
export const libraryQuery = queryOptions({ queryKey: ["files"], queryFn: fetchLibrary });

export type LibraryFile = Awaited<ReturnType<typeof fetchLibrary>>[number];

/** Where a stored file is read: the Worker checks who may see it. */
export function fileUrl(id: string) {
  return `/api/files/${id}/content`;
}
