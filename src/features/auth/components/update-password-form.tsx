"use client";

import { FieldError } from "@/components/form/field-error";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { useFormAction } from "@/components/form/use-form-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { updatePasswordAction } from "../actions";

export function UpdatePasswordForm() {
  const { state, formProps } = useFormAction(updatePasswordAction);

  return (
    <form {...formProps} className="grid gap-4">
      <FormAlert error={state.error} />

      <div className="grid gap-2">
        <Label htmlFor="password">Contraseña nueva</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(state.fieldErrors?.password)}
          aria-describedby={
            state.fieldErrors?.password ? "password-error" : "password-ayuda"
          }
        />
        {state.fieldErrors?.password ? (
          <FieldError id="password-error" errors={state.fieldErrors.password} />
        ) : (
          <p id="password-ayuda" className="text-sm text-muted-foreground">
            Mínimo 10 caracteres. No valen las que ya estén en filtraciones
            conocidas.
          </p>
        )}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="passwordConfirm">Repite la contraseña</Label>
        <Input
          id="passwordConfirm"
          name="passwordConfirm"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(state.fieldErrors?.passwordConfirm)}
          aria-describedby={
            state.fieldErrors?.passwordConfirm
              ? "passwordConfirm-error"
              : undefined
          }
        />
        <FieldError
          id="passwordConfirm-error"
          errors={state.fieldErrors?.passwordConfirm}
        />
      </div>

      <SubmitButton className="w-full" pendingLabel="Guardando...">
        Guardar contraseña
      </SubmitButton>
    </form>
  );
}
