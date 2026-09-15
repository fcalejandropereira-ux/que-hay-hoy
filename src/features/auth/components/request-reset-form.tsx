"use client";

import { useActionState } from "react";

import { FieldError } from "@/components/form/field-error";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { emptyFormState } from "@/lib/forms";

import { requestPasswordResetAction } from "../actions";

export function RequestResetForm() {
  const [state, formAction] = useActionState(
    requestPasswordResetAction,
    emptyFormState,
  );

  return (
    <form action={formAction} className="grid gap-4">
      <FormAlert error={state.error} success={state.success} />

      {!state.success && (
        <>
          <div className="grid gap-2">
            <Label htmlFor="email">Correo electrónico</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="tu@correo.com"
              required
              aria-invalid={Boolean(state.fieldErrors?.email)}
              aria-describedby={
                state.fieldErrors?.email ? "email-error" : undefined
              }
            />
            <FieldError id="email-error" errors={state.fieldErrors?.email} />
          </div>

          <SubmitButton className="w-full" pendingLabel="Enviando...">
            Enviar enlace
          </SubmitButton>
        </>
      )}
    </form>
  );
}
