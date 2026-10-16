"use client";

import { useState } from "react";

import { FieldError } from "@/components/form/field-error";
import { FormFeedback } from "@/components/form/form-feedback";
import { reducirImagen } from "@/components/form/reducir-imagen";
import { SubmitButton } from "@/components/form/submit-button";
import { useFormAction } from "@/components/form/use-form-action";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { FormState } from "@/lib/forms";

import type { Profile } from "../types";
import { initials } from "../utils";

type ProfileAction = (
  state: FormState,
  formData: FormData,
) => Promise<FormState>;

/**
 * Formulario de perfil, compartido entre el onboarding y la edición posterior.
 * La acción se recibe como prop: la pantalla decide si además marca el
 * onboarding como terminado.
 */
export function ProfileForm({
  action,
  profile,
  submitLabel,
  pendingLabel,
  showBio = true,
  next,
}: {
  action: ProfileAction;
  profile: Pick<Profile, "display_name" | "bio" | "avatar_url">;
  submitLabel: string;
  pendingLabel: string;
  showBio?: boolean;
  /** Solo en el onboarding: a dónde seguir al terminar. */
  next?: string;
}) {
  const { state, formProps } = useFormAction(action);
  const [preview, setPreview] = useState<string | null>(null);
  const [preparando, setPreparando] = useState(false);

  const avatarSrc = preview ?? profile.avatar_url ?? undefined;

  return (
    <form {...formProps} className="grid gap-5">
      {next && <input type="hidden" name="next" value={next} />}
      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          <AvatarImage src={avatarSrc} alt="" />
          <AvatarFallback>{initials(profile.display_name)}</AvatarFallback>
        </Avatar>

        <div className="grid flex-1 gap-2">
          <Label htmlFor="avatar">Foto de perfil</Label>
          <Input
            id="avatar"
            name="avatar"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async (event) => {
              const campo = event.currentTarget;
              let file = event.target.files?.[0];
              campo.setCustomValidity("");
              setPreparando(false);

              // Una foto de móvil no cabe en el envío del formulario: se
              // reduce antes (ver `reducirImagen`). Mientras tanto, el campo
              // no deja enviar.
              if (file) {
                setPreparando(true);
                campo.setCustomValidity(
                  "Espera un momento: estamos preparando la imagen.",
                );
                const reducida = await reducirImagen(file, { ladoMaximo: 512 });
                // Se eligió otra foto mientras tanto: manda la última.
                if (campo.files?.[0] !== file) return;
                campo.setCustomValidity("");
                setPreparando(false);
                if (reducida !== file) {
                  const transferencia = new DataTransfer();
                  transferencia.items.add(reducida);
                  campo.files = transferencia.files;
                  file = reducida;
                }
              }

              setPreview((anterior) => {
                // `createObjectURL` retiene el archivo hasta que se revoca a
                // mano: sin esto, probar diez fotos deja diez retenidas.
                if (anterior) URL.revokeObjectURL(anterior);
                return file ? URL.createObjectURL(file) : null;
              });
            }}
            aria-describedby={
              state.fieldErrors?.avatar ? "avatar-error" : "avatar-ayuda"
            }
          />
          {state.fieldErrors?.avatar ? (
            <FieldError id="avatar-error" errors={state.fieldErrors.avatar} />
          ) : (
            <p id="avatar-ayuda" className="text-sm text-muted-foreground">
              {preparando
                ? "Preparando la imagen…"
                : preview
                  ? "Así se verá. Se sube al guardar."
                  : "JPG, PNG o WebP. Opcional."}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="displayName">Nombre</Label>
        <Input
          id="displayName"
          name="displayName"
          defaultValue={profile.display_name}
          autoComplete="name"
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

      {showBio && (
        <div className="grid gap-2">
          <Label htmlFor="bio">Sobre ti</Label>
          <textarea
            id="bio"
            name="bio"
            rows={3}
            maxLength={280}
            defaultValue={profile.bio ?? ""}
            placeholder="Cuéntanos qué te gusta descubrir en San Miguel."
            className="w-full resize-y rounded-2xl border border-input bg-card px-3.5 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm"
            aria-invalid={Boolean(state.fieldErrors?.bio)}
            aria-describedby={state.fieldErrors?.bio ? "bio-error" : undefined}
          />
          <FieldError id="bio-error" errors={state.fieldErrors?.bio} />
        </div>
      )}

      <div className="grid gap-3">
        <FormFeedback state={state} />
        <SubmitButton pendingLabel={pendingLabel}>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
