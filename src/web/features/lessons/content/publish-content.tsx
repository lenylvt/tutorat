import { useMutation, useQueryClient } from "@tanstack/react-query";
import { XIcon } from "@/web/lib/icons";
import { useState } from "react";

import { FilePicker } from "@/web/features/files";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Field, FieldLabel } from "@/web/lib/ui/field";
import { Spinner } from "@/web/lib/ui/spinner";
import { Textarea } from "@/web/lib/ui/textarea";

import { lessonQuery } from "../lesson-queries";

/** The tutor posts notes, board photos and files to the lesson. */
export function PublishContent({ lessonId, subjectId }: { lessonId: string; subjectId: string }) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [fileIds, setFileIds] = useState<Array<string>>([]);

  const publish = useMutation({
    mutationFn: async () =>
      call(
        api.api.lessons[":id"].contents.$post({
          param: { id: lessonId },
          json: { body: body.trim(), fileIds },
        }),
      ),
    onSuccess: () => {
      setBody("");

      setFileIds([]);

      toastSuccess("Contenu publié");
    },
    onError: (error) => toastError(error, () => publish.mutate()),
    onSettled: async () => queryClient.invalidateQueries(lessonQuery(lessonId)),
  });

  const isEmpty = body.trim() === "" && fileIds.length === 0;

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();

        publish.mutate();
      }}
    >
      <Field>
        <FieldLabel>Notes de séance</FieldLabel>
        <Textarea
          maxLength={5000}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Ce qu’on a vu, les exercices à refaire…"
          value={body}
        />
      </Field>
      {fileIds.length > 0 && (
        <p className="flex items-center gap-2 text-muted-foreground text-sm">
          {fileIds.length} fichier{fileIds.length > 1 ? "s" : ""} joint
          {fileIds.length > 1 ? "s" : ""}
          <Button
            aria-label="Retirer les fichiers"
            onClick={() => setFileIds([])}
            size="icon-xs"
            variant="ghost"
          >
            <XIcon aria-hidden="true" />
          </Button>
        </p>
      )}
      <div className="flex flex-wrap gap-2 max-sm:*:flex-1">
        <FilePicker
          onPick={(picked) => setFileIds((current) => [...new Set([...current, ...picked])])}
          subjectId={subjectId}
        />
        <Button className="flex-1" disabled={isEmpty || publish.isPending} type="submit">
          {publish.isPending && <Spinner aria-hidden="true" />}
          {isEmpty ? "Écrivez ou joignez un fichier" : "Publier"}
        </Button>
      </div>
    </form>
  );
}
