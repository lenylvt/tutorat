import { useQuery } from "@tanstack/react-query";
import { CalendarPlusIcon, CopyIcon } from "@/web/lib/icons";

import { ActionRow } from "@/web/lib/screen/action-row";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/web/lib/ui/alert-dialog";
import { Button } from "@/web/lib/ui/button";
import { Input } from "@/web/lib/ui/input";
import { Spinner } from "@/web/lib/ui/spinner";

import { agendaFeedQuery } from "./agenda-feed-query";
import { useCreateAgendaFeed, useRemoveAgendaFeed } from "./use-agenda-feed";

async function copy(url: string) {
  try {
    await navigator.clipboard.writeText(url);

    toastSuccess("Lien copié");
  } catch {
    // Plain HTTP (the app opened on the LAN) has no clipboard: the field below stays selectable.
    toastError(new Error("Copie impossible ici : sélectionnez le lien et copiez-le."));
  }
}

function RemoveFeedButton({ onRemove }: { onRemove: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive-outline" />}>
        Désactiver le lien
      </AlertDialogTrigger>
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>Désactiver le lien d’agenda ?</AlertDialogTitle>
          <AlertDialogDescription>
            Les agendas abonnés ne recevront plus vos séances. Un nouveau lien pourra être créé,
            mais il faudra s’y abonner à nouveau.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="ghost" />}>Garder le lien</AlertDialogClose>
          <AlertDialogClose onClick={onRemove} render={<Button variant="destructive" />}>
            Désactiver le lien
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}

function FeedLinks({ url, onRemove }: { url: string; onRemove: () => void }) {
  const webcal = url.replace(/^https?:/u, "webcal:");

  return (
    <div className="flex flex-col gap-4">
      <Input
        aria-label="Lien de votre agenda"
        onFocus={(event) => event.currentTarget.select()}
        readOnly
        value={url}
      />
      <ActionRow danger={<RemoveFeedButton onRemove={onRemove} />}>
        <Button render={<a href={webcal} />}>
          <CalendarPlusIcon aria-hidden="true" />
          S’abonner avec Calendrier
        </Button>
        <Button
          render={
            <a
              href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`}
              rel="noreferrer"
              target="_blank"
            />
          }
          variant="outline"
        >
          S’abonner avec Google Agenda
        </Button>
        <Button onClick={() => void copy(url)} variant="outline">
          <CopyIcon aria-hidden="true" />
          Copier le lien
        </Button>
      </ActionRow>
    </div>
  );
}

/** Lessons in the phone's own calendar, kept up to date by a secret subscription address. */
export function AgendaSection() {
  const feed = useQuery(agendaFeedQuery);
  const create = useCreateAgendaFeed();
  const remove = useRemoveAgendaFeed();

  return (
    <Section
      description="Vos séances s’ajoutent à l’agenda de votre téléphone et s’y mettent à jour, annulations comprises."
      hint="Ce lien est personnel : toute personne qui l’a voit vos séances. Désactivez-le s’il a circulé."
      title="Mon agenda"
    >
      {feed.isPending && <LoadingRows count={1} />}
      {feed.isError && <ErrorState error={feed.error} onRetry={() => void feed.refetch()} />}
      {feed.data?.url && <FeedLinks onRemove={() => remove.mutate()} url={feed.data.url} />}
      {feed.data && feed.data.url === null && (
        <Button
          className="self-start max-sm:self-stretch"
          disabled={create.isPending}
          onClick={() => create.mutate()}
        >
          {create.isPending ? (
            <Spinner aria-hidden="true" />
          ) : (
            <CalendarPlusIcon aria-hidden="true" />
          )}
          Ajouter mes séances à mon agenda
        </Button>
      )}
    </Section>
  );
}
