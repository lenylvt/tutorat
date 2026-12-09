import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { identifiantOf, MONLYCEE_DOMAIN, monlyceeAddressSchema } from "@/shared/auth";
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
  const tokens = [
    ...new Set(
      text
        .split(/[\s,;]+/u)
        .map((token) => token.trim().toLowerCase())
        .filter((token) => token !== ""),
    ),
  ];

  const addresses: Array<string> = [];
  const invalid: Array<string> = [];

  for (const token of tokens) {
    const parsed = monlyceeAddressSchema.safeParse(token);

    if (parsed.success) {
      addresses.push(parsed.data);
    } else {
      invalid.push(token);
    }
  }

  return { addresses: [...new Set(addresses)], invalid };
}

function AllowlistEditor({ initial, canEdit }: { initial: Array<string>; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const [text, setText] = useState(initial.map(identifiantOf).join("\n"));
  const { addresses, invalid } = parseIdentifiants(text);
  const hasInvalid = invalid.length > 0;

  const save = useMutation({
    mutationFn: async () =>
      call(api.api.team.school.allowlist.$put({ json: { emails: addresses } })),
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

        if (!hasInvalid) {
          save.mutate();
        }
      }}
    >
      <Field>
        <FieldLabel>Identifiants {MONLYCEE_DOMAIN} autorisés</FieldLabel>
        <Textarea
          className="min-h-40 font-mono"
          disabled={!canEdit}
          onChange={(event) => setText(event.target.value)}
          placeholder={"jeanne.martin\npaul.durand"}
          value={text}
        />
        <FieldDescription className="tabular-nums">
          {addresses.length} identifiant{addresses.length > 1 ? "s" : ""}, un par ligne. Pas besoin
          du @{MONLYCEE_DOMAIN}.
        </FieldDescription>
        {hasInvalid && (
          <p className="text-destructive-foreground text-sm" role="alert">
            À corriger avant d’enregistrer : {invalid.slice(0, 5).join(", ")}
            {invalid.length > 5 ? ` et ${invalid.length - 5} autres` : ""}.
          </p>
        )}
      </Field>
      {canEdit && (
        <Button disabled={save.isPending || hasInvalid} type="submit">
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
          : "L’accès est ouvert à tout compte. Activez la restriction dans Réglages pour utiliser cette liste."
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
