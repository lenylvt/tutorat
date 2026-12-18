import { InboxIcon, LinkIcon } from "@/web/lib/icons";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { MONLYCEE_WEBMAIL_URL } from "@/shared/auth";
import { sessionQuery } from "@/web/features/session";
import { authClient } from "@/web/lib/auth-client";
import { Button } from "@/web/lib/ui/button";
import { CardPanel } from "@/web/lib/ui/card";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { OTPField, OTPFieldInput, OTPFieldSeparator } from "@/web/lib/ui/otp-field";
import { Spinner } from "@/web/lib/ui/spinner";

const CODE_LENGTH = 6;

type SentPanelProps = {
  email: string;
  devLink: string | null;
  devCode: string | null;
  onChangeEmail: () => void;
};

/**
 * After the mail is sent. The code is the way in for the installed app: on phones the link opens
 * the default browser, whose cookies the app never sees. In a browser the link works too, and the
 * session poll of the login page notices it.
 */
export function SentPanel({ email, devLink, devCode, onChangeEmail }: SentPanelProps) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  async function submit(value: string) {
    setIsChecking(true);

    setCodeError(null);

    try {
      const { error } = await authClient.signIn.emailOtp({ email, otp: value });

      if (error) {
        setCode("");

        setCodeError(
          error.code === "TOO_MANY_ATTEMPTS"
            ? "Trop d’essais. Demandez un nouveau code."
            : "Code incorrect ou expiré. Vérifiez le dernier e-mail reçu.",
        );

        return;
      }

      await queryClient.cancelQueries({ queryKey: sessionQuery.queryKey });

      const { viewer } = await queryClient.fetchQuery({ ...sessionQuery, staleTime: 0 });

      if (!viewer) {
        setCodeError("Session introuvable. Demandez un nouveau code.");

        return;
      }
    } catch {
      setCodeError("Connexion interrompue. Vérifiez votre réseau puis réessayez.");
    } finally {
      setIsChecking(false);
    }
  }

  return (
    <CardPanel className="flex flex-col gap-4">
      <p className="text-muted-foreground">
        Un code et un lien ont été envoyés à{" "}
        <span className="break-all font-medium text-foreground">{email}</span>. Pensez à regarder
        dans les spams.
      </p>
      <Button
        render={<a href={MONLYCEE_WEBMAIL_URL} rel="noreferrer" target="_blank" />}
        size="lg"
        variant="outline"
      >
        <InboxIcon aria-hidden="true" />
        Ouvrir ma messagerie
      </Button>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();

          if (code.length === CODE_LENGTH) {
            void submit(code);
          } else {
            setCodeError(`Saisissez les ${CODE_LENGTH} chiffres du code.`);
          }
        }}
      >
        <Field invalid={codeError !== null}>
          <FieldLabel>Code reçu par e-mail</FieldLabel>
          <OTPField
            autoComplete="one-time-code"
            disabled={isChecking}
            length={CODE_LENGTH}
            onValueChange={(value) => {
              setCode(value);

              setCodeError(null);
            }}
            onValueComplete={(value) => void submit(value)}
            size="lg"
            value={code}
          >
            <OTPFieldInput aria-invalid={codeError !== null} />
            <OTPFieldInput aria-invalid={codeError !== null} aria-label="Chiffre 2 sur 6" />
            <OTPFieldInput aria-invalid={codeError !== null} aria-label="Chiffre 3 sur 6" />
            <OTPFieldSeparator />
            <OTPFieldInput aria-invalid={codeError !== null} aria-label="Chiffre 4 sur 6" />
            <OTPFieldInput aria-invalid={codeError !== null} aria-label="Chiffre 5 sur 6" />
            <OTPFieldInput aria-invalid={codeError !== null} aria-label="Chiffre 6 sur 6" />
          </OTPField>
          {codeError === null ? (
            <FieldDescription>
              {devCode ? `Code de développement : ${devCode}` : "Ou ouvrez le lien de l’e-mail."}
            </FieldDescription>
          ) : (
            <FieldError match>{codeError}</FieldError>
          )}
        </Field>
        <Button disabled={isChecking} size="lg" type="submit">
          {isChecking && <Spinner aria-hidden="true" />}
          {isChecking ? "Connexion…" : "Me connecter"}
        </Button>
      </form>
      {devLink && (
        <Button render={<a href={devLink} />} variant="outline">
          <LinkIcon aria-hidden="true" />
          Ouvrir le lien (développement)
        </Button>
      )}
      <Button onClick={onChangeEmail} variant="ghost">
        Changer d’identifiant ou renvoyer
      </Button>
    </CardPanel>
  );
}
