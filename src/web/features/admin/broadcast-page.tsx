import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { z } from "zod";

import { LEVELS, ROLES } from "@/shared/db/schema";
import { LEVEL_LABELS } from "@/shared/levels";
import { ROLE_LABELS } from "@/shared/roles";
import { broadcastSchema } from "@/shared/team/people";
import { useSchool } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { Field, FieldDescription, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { Textarea } from "@/web/lib/ui/textarea";

import { ChipFilter } from "./chip-filter";
import { SendBroadcastDialog } from "./send-broadcast-dialog";

type Broadcast = z.infer<typeof broadcastSchema>;

type Filter = Broadcast["filter"];

const EMPTY_FILTER = { roles: [], levels: [], classIds: [], subjectIds: [] } satisfies Filter;

/** "Toutes les 1re 3", "tous les tuteurs de maths": pick by filter, check who it reaches, then send. */
export function BroadcastPage() {
  const school = useSchool();
  const [filter, setFilter] = useState<Filter>(EMPTY_FILTER);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  const preview = useMutation({
    mutationFn: async (input: Broadcast) => call(api.api.team.broadcast.$post({ json: input })),
    onError: (failure) => toastError(failure),
  });

  const send = useMutation({
    mutationFn: async (input: Broadcast) => call(api.api.team.broadcast.$post({ json: input })),
    onSuccess: (result) => {
      toastSuccess(
        "Notification envoyée",
        `${result.count} personne${result.count > 1 ? "s" : ""}.`,
      );

      setTitle("");

      setBody("");

      preview.reset();
    },
    onError: (failure, input) => toastError(failure, () => send.mutate(input)),
  });

  function changeFilter(next: Filter) {
    setFilter(next);

    preview.mutate({ filter: next, title: "Aperçu", body: "Aperçu", isDryRun: true });
  }

  const recipients = preview.data;

  return (
    <Page
      description="Chaque filtre vide veut dire « tout le monde »."
      title="Notifications groupées"
    >
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Section title="À qui">
          <div className="flex flex-col gap-4">
            <ChipFilter
              label="Rôles"
              onChange={(roles) => changeFilter({ ...filter, roles })}
              options={ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }))}
              value={filter.roles}
            />
            <ChipFilter
              label="Niveaux"
              onChange={(levels) => changeFilter({ ...filter, levels })}
              options={LEVELS.map((level) => ({ value: level, label: LEVEL_LABELS[level] }))}
              value={filter.levels}
            />
            <ChipFilter
              label="Classes"
              onChange={(classIds) => changeFilter({ ...filter, classIds })}
              options={school.classes
                .filter((row) => row.active)
                .map((row) => ({ value: row.id, label: row.code }))}
              value={filter.classIds}
            />
            <ChipFilter
              label="Matières (tuteurs)"
              onChange={(subjectIds) => changeFilter({ ...filter, subjectIds })}
              options={school.subjects
                .filter((row) => row.active)
                .map((row) => ({ value: row.id, label: row.name }))}
              value={filter.subjectIds}
            />
            <p aria-live="polite" className="text-muted-foreground text-sm">
              {recipients === undefined
                ? "Choisissez des filtres pour voir qui recevra la notification."
                : `${recipients.count} personne${recipients.count > 1 ? "s" : ""}${recipients.sample.length > 0 ? ` : ${recipients.sample.join(", ")}${recipients.count > recipients.sample.length ? "…" : ""}` : ""}`}
            </p>
          </div>
        </Section>
        <Section title="Message">
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
            }}
          >
            <Field>
              <FieldLabel>Titre</FieldLabel>
              <Input
                maxLength={120}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Salle d’étude fermée jeudi"
                value={title}
              />
            </Field>
            <Field>
              <FieldLabel>Texte</FieldLabel>
              <Textarea
                maxLength={1000}
                onChange={(event) => setBody(event.target.value)}
                value={body}
              />
              <FieldDescription>
                Envoyé en notification et gardé dans la cloche de chacun.
              </FieldDescription>
            </Field>
            {error && (
              <p className="text-destructive-foreground text-xs" role="alert">
                {error}
              </p>
            )}
            <SendBroadcastDialog
              count={recipients?.count ?? null}
              isPending={send.isPending}
              onConfirm={() => send.mutate({ filter, title, body, isDryRun: false })}
              onOpen={() => {
                const parsed = broadcastSchema.safeParse({ filter, title, body, isDryRun: false });

                if (!parsed.success) {
                  setError(parsed.error.issues[0]?.message ?? "Écrivez un titre et un texte.");

                  return false;
                }

                setError(null);

                if (recipients === undefined) {
                  preview.mutate({ ...parsed.data, isDryRun: true });
                }

                return true;
              }}
            />
          </form>
        </Section>
      </div>
    </Page>
  );
}
