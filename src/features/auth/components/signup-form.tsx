"use client";

import { FieldError } from "@/components/form/field-error";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { useFormAction } from "@/components/form/use-form-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { signUpAction } from "../actions";

/** `next`: a dónde seguir después del perfil, si se venía de algún sitio. */
export function SignUpForm({ next }: { next?: string }) {
  const { state, formProps } = useFormAction(signUpAction);

  return (
    <form {...formProps} className="grid gap-4">
      <FormAlert error={state.error} />
      {next && <input type="hidden" name="next" value={next} />}

      <div className="grid gap-2">
        <Label htmlFor="displayName">Nombre</Label>
        <Input
          id="displayName"
          name="displayName"
          autoComplete="name"
          placeholder="Cómo quieres que te llamemos"
          required
          aria-invalid={Boolean(state.fieldErrors?.displayName)}
          aria-describedby={
            state.fieldErrors?.displayName ? "displayName-error" : undefined
          }
        />
        <FieldError
          id="displayName-error"
          errors={state.fieldErrors?.displayName}
        />
      </div>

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

      <div className="grid gap-2">
        <Label htmlFor="password">Contraseña</Label>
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

      <SubmitButton className="w-full" pendingLabel="Creando cuenta...">
        Crear cuenta
      </SubmitButton>

      {/* En otra pestaña: aquí se perdería lo ya escrito en el formulario. */}
      <p className="text-center text-xs text-pretty text-muted-foreground">
        Al crear tu cuenta aceptas los{" "}
        <a
          href="/terminos"
          target="_blank"
          className="font-medium text-foreground underline underline-offset-2"
        >
          términos de uso
        </a>{" "}
        y la{" "}
        <a
          href="/privacidad"
          target="_blank"
          className="font-medium text-foreground underline underline-offset-2"
        >
          política de privacidad
        </a>
        .
      </p>
    </form>
  );
}
