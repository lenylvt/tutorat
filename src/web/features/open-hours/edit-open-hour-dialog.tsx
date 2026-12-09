import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { z } from "zod";

import { OPEN_HOURS_NAME } from "@/shared/open-hours-name";
import type { OpenHourAudience } from "@/shared/open-hours";
import { openHourEditSchema } from "@/shared/team/open-hour-edit";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { PencilIcon } from "@/web/lib/icons";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import {
  Dialog,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@/web/lib/ui/dialog";
import { Field, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { Spinner } from "@/web/lib/ui/spinner";
import { Textarea } from "@/web/lib/ui/textarea";

import { AudienceFields } from "./audience-fields";
import { AudienceChapters } from "./audience-chapters";

type EditOpenHourDialogProps = {
  lessonId: string;
  subjectId: string;
  openHour: { capacity: number; description: string | null };
  audience: OpenHourAudience;
};

/** The team changes an Open Hour's places, message and audience; seats taken stay taken. */
export function EditOpenHourDialog({
  lessonId,
  subjectId,
  openHour,
  audience,
}: EditOpenHourDialogProps) {
  const queryClient = useQueryClient();
  const [isOpen, setOpen] = useState(false);
  const [capacity, setCapacity] = useState(openHour.capacity);
  const [description, setDescription] = useState(openHour.description ?? "");
  const [draftAudience, setDraftAudience] = useState(audience);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async (edit: z.infer<typeof openHourEditSchema>) =>
      call(api.api.team["open-hours"][":id"].$put({ param: { id: lessonId }, json: edit })),
    onSuccess: () => {
      setOpen(false);

      toastSuccess(`${OPEN_HOURS_NAME} modifiées`);
    },
    onError: (failure) => toastError(failure),
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["lessons", lessonId] }),
  });

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          setCapacity(openHour.capacity);

          setDescription(openHour.description ?? "");

          setDraftAudience(audience);

          setError(null);
        }
      }}
      open={isOpen}
    >
      <DialogTrigger render={<Button variant="outline" />}>
        <PencilIcon aria-hidden="true" />
        Places et public
      </DialogTrigger>
      <DialogPopup className="sm:max-w-xl">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();

            const parsed = openHourEditSchema.safeParse({
              capacity,
              description,
              audience: draftAudience,
            });

            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Modification invalide.");

              return;
            }

            setError(null);

            save.mutate(parsed.data);
          }}
        >
          <DialogHeader>
            <DialogTitle>Places et public</DialogTitle>
          </DialogHeader>
          <DialogPanel className="flex flex-col gap-4">
            <Field>
              <FieldLabel>Places</FieldLabel>
              <Input
                className="pointer-coarse:text-[16px]"
                inputMode="numeric"
                max={60}
                min={1}
                onChange={(event) => setCapacity(Number(event.target.value))}
                type="number"
                value={capacity}
              />
            </Field>
            <Field>
              <FieldLabel>Message aux élèves</FieldLabel>
              <Textarea
                maxLength={300}
                onChange={(event) => setDescription(event.target.value)}
                value={description}
              />
            </Field>
            <AudienceFields onChange={setDraftAudience} value={draftAudience} />
            <AudienceChapters
              audience={draftAudience}
              onChange={(chapterIds) => setDraftAudience({ ...draftAudience, chapterIds })}
              subjectId={subjectId}
            />
            {error && <p className="text-destructive-foreground text-sm">{error}</p>}
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>Fermer</DialogClose>
            <Button disabled={save.isPending} type="submit">
              {save.isPending && <Spinner aria-hidden="true" />}
              Enregistrer
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
