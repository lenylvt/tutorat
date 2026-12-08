import { createFileRoute } from "@tanstack/react-router";

import { TutoringRecordPage } from "@/web/features/tutor-record";

export const Route = createFileRoute("/_app/profil_/attestation")({
  component: TutoringRecordPage,
});
