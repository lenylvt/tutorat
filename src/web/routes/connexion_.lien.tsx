import { createFileRoute } from "@tanstack/react-router";

import { MagicLinkPage } from "@/web/features/auth";
import { magicLinkSearchSchema } from "@/web/features/auth/magic-link-search";

function MagicLinkRoute() {
  const { jeton, retour } = Route.useSearch();

  return <MagicLinkPage returnPath={retour} token={jeton ?? ""} />;
}

export const Route = createFileRoute("/connexion_/lien")({
  validateSearch: magicLinkSearchSchema,
  component: MagicLinkRoute,
});
