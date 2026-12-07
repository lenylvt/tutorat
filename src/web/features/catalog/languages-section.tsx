import { useState } from "react";

import type { School } from "@/web/features/session";
import { DeleteButton } from "@/web/lib/controls/delete-button";
import { Section } from "@/web/lib/screen/section";
import { Button } from "@/web/lib/ui/button";
import { Input } from "@/web/lib/ui/input";

import { ActiveSwitch } from "./active-switch";
import { useLanguageMutations } from "./school-mutations";

export function LanguagesSection({
  languages,
  canEdit,
}: {
  languages: School["languages"];
  canEdit: boolean;
}) {
  const { create, update, remove } = useLanguageMutations();
  const [name, setName] = useState("");

  return (
    <Section
      description="Les langues vivantes que les élèves déclarent dans leur profil."
      isFlush
      title="Langues"
    >
      {languages.length === 0 && (
        <p className="px-4 py-3 text-muted-foreground">Aucune langue pour l’instant.</p>
      )}
      {languages.map((language) => (
        <div className="flex min-h-11 items-center gap-2 px-4 py-1.5" key={language.id}>
          <span className={language.active ? "flex-1" : "flex-1 text-muted-foreground"}>
            {language.name}
          </span>
          <ActiveSwitch
            isActive={language.active}
            isDisabled={!canEdit}
            label={language.name}
            onChange={(active) => update.mutate({ id: language.id, name: language.name, active })}
          />
          {canEdit && (
            <DeleteButton
              consequence="Les élèves qui l’avaient déclarée ne l’ont plus dans leur profil."
              isIconOnly
              label={`Supprimer ${language.name}`}
              onConfirm={() => remove.mutate(language.id)}
              question={`Supprimer ${language.name} ?`}
            />
          )}
        </div>
      ))}
      {canEdit && (
        <form
          className="flex gap-2 px-4 py-3"
          onSubmit={(event) => {
            event.preventDefault();

            if (name.trim() !== "") {
              create.mutate({ name: name.trim(), active: true });

              setName("");
            }
          }}
        >
          <Input
            aria-label="Nouvelle langue"
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
            placeholder="Espagnol"
            value={name}
          />
          <Button disabled={name.trim() === ""} type="submit" variant="outline">
            Ajouter
          </Button>
        </form>
      )}
    </Section>
  );
}
