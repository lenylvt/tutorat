import { ArrowRightIcon, LinkIcon, MailIcon } from "lucide-react";
import { useForm } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";

import { MONLYCEE_DOMAIN, identifiantSchema } from "@/shared/auth";
import { sessionQuery } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call, errorMessage } from "@/web/lib/api-call";
import { useDocumentTitle } from "@/web/lib/hooks/use-document-title";
import { spring } from "@/web/lib/springs";
import { Button } from "@/web/lib/ui/button";
import {
  Card,
  CardFrame,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from "@/web/lib/ui/card";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { Spinner } from "@/web/lib/ui/spinner";

import { AutoHeight } from "./auto-height";
import { useVisualViewport } from "./use-visual-viewport";

// The link usually opens in another tab: checking the session now and then brings this one in too.
const SESSION_POLL_MS = 3000;
const WEBMAIL_URL = "https://web-mail.monlycee.net";

const formSchema = z.object({ identifiant: identifiantSchema });

type Sent = { identifiant: string; devLink: string | null };

function SentPanel({ identifiant, devLink }: Sent) {
  return (
    <CardPanel className="flex flex-col gap-4">
      <p className="text-muted-foreground">
        Un lien de connexion a été envoyé à{" "}
        <span className="font-medium text-foreground">
          {identifiant}@{MONLYCEE_DOMAIN}
        </span>
        .
      </p>
      <Button render={<a href={WEBMAIL_URL} rel="noreferrer" target="_blank" />} size="lg">
        <MailIcon aria-hidden="true" />
        Ouvrir ma messagerie
      </Button>
      {devLink && (
        <Button render={<a href={devLink} />} size="lg" variant="outline">
          <LinkIcon aria-hidden="true" />
          Ouvrir le lien (développement)
        </Button>
      )}
      <p className="flex items-center gap-2 text-muted-foreground text-sm" role="status">
        <Spinner aria-hidden="true" className="size-4" role="presentation" />
        En attente du lien…
      </p>
    </CardPanel>
  );
}

/** Sign-in: one field, the monlycee.net identifiant, and a button under it. */
export function LoginPage() {
  useDocumentTitle("Connexion");

  const navigate = useNavigate();
  const viewport = useVisualViewport();
  const inputRef = useRef<HTMLInputElement>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  const session = useQuery({
    ...sessionQuery,
    enabled: sent !== null,
    refetchInterval: SESSION_POLL_MS,
  });

  const isSignedIn = Boolean(session.data?.viewer);

  const form = useForm({
    defaultValues: { identifiant: "" },
    validators: { onSubmit: formSchema },
    onSubmit: async ({ value }) => {
      const identifiant = formSchema.parse(value).identifiant;

      setSendError(null);

      try {
        const { devLink } = await call(
          api.api.session["magic-link"].$post({ json: { identifiant } }),
        );

        // Closing the keyboard lets the card glide back to the centre of the screen.
        inputRef.current?.blur();

        setSent({ identifiant, devLink });
      } catch (error) {
        setSendError(errorMessage(error));
      }
    },
  });

  useEffect(() => {
    if (isSignedIn) {
      void navigate({ to: "/", replace: true });
    }
  }, [isSignedIn, navigate]);

  return (
    // Fixed to the visible area: with the keyboard up, the card centres in what is left above it.
    <main
      className="fixed inset-x-0 top-0 flex items-center justify-center overflow-hidden px-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
      style={{ height: viewport.height, transform: `translateY(${viewport.offsetTop}px)` }}
    >
      {/* position only: the card glides to its new centre without being stretched. */}
      <motion.div className="w-full max-w-sm" layout="position" transition={spring.slow}>
        <CardFrame>
          <CardFrameHeader>
            <CardFrameTitle>{sent === null ? "Connexion" : "E-mail envoyé"}</CardFrameTitle>
            <CardFrameDescription>
              {sent === null
                ? `Avec votre compte ${MONLYCEE_DOMAIN}.`
                : "Ouvrez le lien pour vous connecter."}
            </CardFrameDescription>
          </CardFrameHeader>
          <Card>
            <AutoHeight>
              <AnimatePresence initial={false} mode="wait">
                {sent === null ? (
                  <motion.div exit={{ opacity: 0, transition: spring.moderate.exit }} key="form">
                    <CardPanel>
                      <form
                        className="flex flex-col gap-4"
                        noValidate
                        onSubmit={(event) => {
                          event.preventDefault();

                          void form.handleSubmit();
                        }}
                      >
                        <form.Field name="identifiant">
                          {(field) => {
                            const message =
                              field.state.meta.errors[0]?.message ?? sendError ?? undefined;

                            return (
                              <Field invalid={message !== undefined} name={field.name}>
                                <FieldLabel>Identifiant</FieldLabel>
                                <Input
                                  autoCapitalize="none"
                                  autoComplete="username"
                                  autoCorrect="off"
                                  enterKeyHint="go"
                                  onBlur={field.handleBlur}
                                  onChange={(event) => field.handleChange(event.target.value)}
                                  placeholder="prénom.nom"
                                  ref={inputRef}
                                  size="lg"
                                  spellCheck={false}
                                  type="text"
                                  value={field.state.value}
                                />
                                {message === undefined ? (
                                  <FieldDescription>
                                    Le même identifiant que sur l’ENT.
                                  </FieldDescription>
                                ) : (
                                  <FieldError match>{message}</FieldError>
                                )}
                              </Field>
                            );
                          }}
                        </form.Field>
                        <form.Subscribe selector={(state) => state.isSubmitting}>
                          {(isSubmitting) => (
                            <Button disabled={isSubmitting} size="lg" type="submit">
                              {isSubmitting ? <Spinner aria-hidden="true" /> : null}
                              Continuer
                              {!isSubmitting && <ArrowRightIcon aria-hidden="true" />}
                            </Button>
                          )}
                        </form.Subscribe>
                      </form>
                    </CardPanel>
                  </motion.div>
                ) : (
                  <motion.div
                    animate={{ opacity: 1 }}
                    initial={{ opacity: 0 }}
                    key="sent"
                    transition={spring.moderate}
                  >
                    <SentPanel devLink={sent.devLink} identifiant={sent.identifiant} />
                  </motion.div>
                )}
              </AnimatePresence>
            </AutoHeight>
          </Card>
        </CardFrame>
      </motion.div>
    </main>
  );
}
