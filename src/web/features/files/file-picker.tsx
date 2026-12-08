import { useQuery } from "@tanstack/react-query";
import { PaperclipIcon } from "@/web/lib/icons";
import { useState } from "react";

import { LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";
import { Checkbox } from "@/web/lib/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@/web/lib/ui/dialog";
import { Label } from "@/web/lib/ui/label";

import { FileRow } from "./file-row";
import { libraryQuery } from "./files-query";
import { UploadButton } from "./upload-button";

type FilePickerProps = {
  label?: string;
  /** A round icon button (the label becomes its accessible name), for tight spots like a composer. */
  isIconOnly?: boolean;
  subjectId?: string | null;
  onPick: (fileIds: Array<string>) => void;
};

/** Takes files from the library, or imports new ones, then hands their ids back. */
export function FilePicker({
  label = "Joindre des fichiers",
  isIconOnly = false,
  subjectId = null,
  onPick,
}: FilePickerProps) {
  const [isOpen, setOpen] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const library = useQuery({ ...libraryQuery, enabled: isOpen });
  const mine = library.data?.filter((file) => file.isMine) ?? [];

  function toggle(id: string, isOn: boolean) {
    const next = new Set(selected);

    if (isOn) {
      next.add(id);
    } else {
      next.delete(id);
    }

    setSelected(next);
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        setOpen(open);

        setSelected(new Set());
      }}
      open={isOpen}
    >
      {isIconOnly ? (
        <DialogTrigger
          render={
            <Button aria-label={label} className="rounded-full" size="icon" variant="ghost" />
          }
        >
          <PaperclipIcon aria-hidden="true" />
        </DialogTrigger>
      ) : (
        <DialogTrigger render={<Button variant="outline" />}>
          <PaperclipIcon aria-hidden="true" />
          {label}
        </DialogTrigger>
      )}
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>Ma bibliothèque</DialogTitle>
          <DialogDescription>Cochez des fichiers, ou importez-en de nouveaux.</DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex flex-col gap-3">
          <UploadButton
            label="Importer depuis l’appareil"
            onUploaded={(uploaded) =>
              setSelected((current) => new Set([...current, ...uploaded.map((file) => file.id)]))
            }
            subjectId={subjectId}
          />
          {library.isPending && <LoadingRows count={3} />}
          <ul className="flex flex-col divide-y">
            {mine.map((file) => (
              <li className="flex items-center gap-3" key={file.id}>
                <Checkbox
                  aria-label={`Choisir ${file.name}`}
                  checked={selected.has(file.id)}
                  id={`pick-${file.id}`}
                  onCheckedChange={(isOn) => toggle(file.id, isOn)}
                />
                <Label className="min-w-0 flex-1 font-normal" htmlFor={`pick-${file.id}`}>
                  <FileRow file={file} />
                </Label>
              </li>
            ))}
          </ul>
          {library.data && mine.length === 0 && (
            <p className="text-muted-foreground">
              Votre bibliothèque est vide : importez un fichier.
            </p>
          )}
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Annuler</DialogClose>
          <Button
            disabled={selected.size === 0}
            onClick={() => {
              onPick([...selected]);

              setOpen(false);
            }}
          >
            {selected.size === 0
              ? "Cochez un fichier"
              : `Joindre ${selected.size} fichier${selected.size > 1 ? "s" : ""}`}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
