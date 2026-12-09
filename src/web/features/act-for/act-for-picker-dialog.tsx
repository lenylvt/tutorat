import { useState } from "react";

import { PersonCombobox } from "@/web/features/messages";
import { PlusIcon } from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@/web/lib/ui/dialog";

import { startActingFor } from "./switch-act-for";

type ActForPickerDialogProps = {
  /** "Nouvelle demande", the button and the dialog's title. */
  label: string;
  /** Who it is for, said in the dialog: "l’élève", "le tuteur". */
  description: string;
  role: "student" | "tutor";
  /** The person's own page that does it: "/aide", "/groupes/nouveau". */
  path: string;
};

/**
 * Starts something only a person does for themself (a request, a group, Open Hours): pick them,
 * and their own page opens with the team acting for them.
 */
export function ActForPickerDialog({ label, description, role, path }: ActForPickerDialogProps) {
  const [isOpen, setOpen] = useState(false);

  return (
    <Dialog onOpenChange={setOpen} open={isOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        <PlusIcon aria-hidden="true" />
        {label}
      </DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <PersonCombobox
            label="Pour qui"
            onPick={(person) => startActingFor({ id: person.id, name: person.name }, path)}
            role={role}
          />
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}
