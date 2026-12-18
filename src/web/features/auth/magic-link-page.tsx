import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { sessionQuery } from "@/web/features/session";
import { authClient } from "@/web/lib/auth-client";
import { useDocumentTitle } from "@/web/lib/hooks/use-document-title";
import { Button } from "@/web/lib/ui/button";
import {
  Card,
  CardFrame,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from "@/web/lib/ui/card";
import { Spinner } from "@/web/lib/ui/spinner";

type MagicLinkPageProps = { token: string; returnPath: string | undefined };

/**
 * Where the e-mailed link lands. The token is spent here, from script, and not by the link itself:
 * a browser that opens a link twice, or a mail scanner, would otherwise spend it on a request
 * whose cookie never reaches the page that shows.
 */
export function MagicLinkPage({ token, returnPath }: MagicLinkPageProps) {
  useDocumentTitle("Connexion");

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // A query, not an effect: it runs once per token even when React mounts the page twice.
  const verification = useQuery({
    queryKey: ["magic-link", token],
    queryFn: async () => {
      if (token !== "") {
        await authClient.magicLink.verify({ query: { token } });
      }

      // Signed in or not is what the session says, whatever the verify call answered: an already
      // spent token still lands here signed in if an earlier open of this link worked.
      await queryClient.cancelQueries({ queryKey: sessionQuery.queryKey });

      const { viewer } = await queryClient.fetchQuery({ ...sessionQuery, staleTime: 0 });

      return viewer !== null;
    },
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });

  const isSignedIn = verification.data === true;

  useEffect(() => {
    if (isSignedIn) {
      void navigate({ href: returnPath ?? "/", replace: true });
    }
  }, [isSignedIn, navigate, returnPath]);

  const hasFailed = verification.isError || verification.data === false;

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="w-full max-w-sm">
        <CardFrame>
          <CardFrameHeader>
            <CardFrameTitle>{hasFailed ? "Lien expiré" : "Connexion"}</CardFrameTitle>
            <CardFrameDescription>
              {hasFailed ? "Ce lien a déjà servi ou n’est plus valable." : "Connexion en cours…"}
            </CardFrameDescription>
          </CardFrameHeader>
          <Card>
            <CardPanel>
              {hasFailed ? (
                <Button render={<Link replace to="/connexion" />} size="lg" className="w-full">
                  Recevoir un nouveau code
                </Button>
              ) : (
                <div aria-busy="true" className="flex justify-center" role="status">
                  <Spinner aria-label="Connexion en cours" />
                </div>
              )}
            </CardPanel>
          </Card>
        </CardFrame>
      </div>
    </main>
  );
}
