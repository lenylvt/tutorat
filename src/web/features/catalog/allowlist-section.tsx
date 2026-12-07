import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useSession } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/web/lib/ui/field";
import { Textarea } from "@/web/lib/ui/textarea";

const allowlistQuery = {
  queryKey: ["team", "allowlist"],
  queryFn: async () => call(api.api.team.school.allowlist.$get()),
};

function parseIdentifiants(text: string) {
  return [
    ...new Set(
      text
        .split(/[\s,;]+/u)
        .map((line) => line.trim().toLowerCase())
        .filter((line) => line !== ""),
    ),
  ];
}

function AllowlistEditor({ initial, canEdit }: { initial: Array<string>; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const [text, setText] = useState(initial.join("\n"));
  const identifiants = parseIdentifiants(text);

  const save = useMutation({
    mutationFn: async () => call(api.api.team.school.allowlist.$put({ json: { identifiants } })),
    onSuccess: (result) =>
      toastSuccess(
        "Liste enregistrée",
        `${result.count} identifiant${result.count > 1 ? "s" : ""}.`,
      ),
    onError: (error) => toastError(error, () => save.mutate()),
    onSettled: async () => queryClient.invalidateQueries({ queryKey: allowlistQuery.queryKey }),
  });

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();

        save.mutate();
      }}
    >
      <Field>
        <FieldLabel>Identifiants ENT autorisés</FieldLabel>
        <Textarea
          className="min-h-40 font-mono"
          disabled={!canEdit}
          onChange={(event) => setText(event.target.value)}
          placeholder={"jeanne.martin\npaul.durand"}
          value={text}
        />
        <FieldDescription className="tabular-nums">
          {identifiants.length} identifiant{identifiants.length > 1 ? "s" : ""}, un par ligne.
          Collez la liste exportée de l’ENT.
        </FieldDescription>
      </Field>
      {canEdit && (
        <Button className="self-start" disabled={save.isPending} type="submit">
          {save.isPending ? "Enregistrement…" : "Enregistrer la liste"}
        </Button>
      )}
    </form>
  );
}

/** Who may sign in when access is restricted to the lycée's own list. */
export function AllowlistSection({ canEdit }: { canEdit: boolean }) {
  const allowlist = useQuery(allowlistQuery);
  const isRestricted = useSession().settings.isAccessRestricted;

  return (
    <Section
      description={
        isRestricted
          ? "L’accès est limité : seuls ces identifiants peuvent se connecter."
          : "L’accès est ouvert à tous les identifiants. Activez la restriction dans Réglages pour utiliser cette liste."
      }
      title="Liste d’accès"
    >
      {allowlist.isPending && <LoadingRows count={2} />}
      {allowlist.isError && (
        <ErrorState error={allowlist.error} onRetry={() => void allowlist.refetch()} />
      )}
      {allowlist.data && <AllowlistEditor canEdit={canEdit} initial={allowlist.data} />}
    </Section>
  );
}
