"use client";

import { useActionState } from "react";

import { FieldError } from "@/components/form/field-error";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { emptyFormState } from "@/lib/forms";

import { resendConfirmationAction } from "../actions";

/**
 * «¿No te llegó?» — pide otra vez el correo de confirmación.
 *
 * Si ya sabemos el correo (llega en la URL tras registrarse), va escrito y
 * basta con pulsar. Si no, se pide.
 */
export function ResendConfirmationForm({ email }: { email?: string }) {
  const [state, formAction] = useActionState(
    resendConfirmationAction,
    emptyFormState,
  );

  return (
    <form action={formAction} className="grid gap-3">
      <FormAlert error={state.error} success={state.success} />

      {!state.success && (
        <>
          <div className={email ? "sr-only" : "grid gap-2"}>
            <Label htmlFor="reenvio-email">
              Correo con el que te registraste
            </Label>
            <Input
              id="reenvio-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="tu@correo.com"
              defaultValue={email}
              required
              aria-invalid={Boolean(state.fieldErrors?.email)}
              aria-describedby={
                state.fieldErrors?.email ? "reenvio-email-error" : undefined
              }
            />
            <FieldError
              id="reenvio-email-error"
              errors={state.fieldErrors?.email}
            />
          </div>

          <SubmitButton
            variant="outline"
            className="w-full"
            pendingLabel="Enviando…"
          >
            Reenviar el correo
          </SubmitButton>
        </>
      )}
    </form>
  );
}
