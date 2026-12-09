import { useState } from "react";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { EllipsisVerticalIcon } from "@/web/lib/icons";
import { toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/web/lib/ui/menu";

import { AssignRequestDialog } from "./assign-request-dialog";
import { EditRequestDialog } from "./edit-request-dialog";
import type { TeamRequest } from "./team-request";
import { useTeamChange } from "./use-team-change";

type OpenDialog = "assign" | "edit" | null;

/** The team's actions on one request of the list, besides cancelling it. */
export function TeamRequestActions({ request }: { request: TeamRequest }) {
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);

  const broadcast = useTeamChange(
    [["requests"]],
    async () => call(api.api.team.requests[":id"].broadcast.$post({ param: { id: request.id } })),
    () => toastSuccess("Demande proposée à tous les tuteurs"),
  );

  const reopen = useTeamChange(
    [["requests"]],
    async () => call(api.api.team.requests[":id"].reopen.$post({ param: { id: request.id } })),
    () => toastSuccess("Demande rouverte", `${request.studentName} est prévenu.`),
  );

  if (request.status === "cancelled") {
    return (
      <Button
        disabled={reopen.isPending}
        onClick={() => reopen.mutate(undefined)}
        size="sm"
        variant="outline"
      >
        Rouvrir
      </Button>
    );
  }

  if (request.status !== "open") {
    return null;
  }

  const isExclusive = request.targetTutorId !== null;

  return (
    <>
      <Button onClick={() => setOpenDialog("assign")} size="sm">
        Attribuer
      </Button>
      <Menu>
        <MenuTrigger
          render={
            <Button
              aria-label={`Autres actions sur la demande de ${request.studentName}`}
              size="icon-sm"
              variant="ghost"
            />
          }
        >
          <EllipsisVerticalIcon aria-hidden="true" />
        </MenuTrigger>
        <MenuPopup align="end">
          <MenuItem onClick={() => setOpenDialog("edit")}>Modifier la demande</MenuItem>
          {isExclusive && (
            <MenuItem disabled={broadcast.isPending} onClick={() => broadcast.mutate(undefined)}>
              Proposer à tous les tuteurs
            </MenuItem>
          )}
        </MenuPopup>
      </Menu>
      {openDialog === "assign" && (
        <AssignRequestDialog
          isOpen
          onOpenChange={(isOpen) => setOpenDialog(isOpen ? "assign" : null)}
          request={request}
        />
      )}
      {openDialog === "edit" && (
        <EditRequestDialog
          isOpen
          onOpenChange={(isOpen) => setOpenDialog(isOpen ? "edit" : null)}
          request={request}
        />
      )}
    </>
  );
}
