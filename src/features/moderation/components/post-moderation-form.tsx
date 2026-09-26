"use client";

import { useActionState } from "react";

import { EyeIcon, EyeOffIcon } from "lucide-react";

import { FieldError } from "@/components/form/field-error";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { setPostHiddenAction } from "@/features/moderation/actions";
import { emptyFormState } from "@/lib/forms";

/**
 * Retirar del público una publicación, o devolverla.
 *
 * Retirar no borra: la fila sigue ahí, su negocio la sigue viendo y la
 * decisión se puede deshacer. Borrar contenido ajeno sin poder revisarlo
 * después es lo que convierte un error de moderación en algo irreparable.
 */
export function PostModerationForm({
  postId,
  isHidden,
}: {
  postId: string;
  isHidden: boolean;
}) {
  const [state, formAction] = useActionState(
    setPostHiddenAction,
    emptyFormState,
  );

  return (
    <form action={formAction} className="grid gap-2">
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="hidden" value={String(!isHidden)} />

      <FormAlert error={state.error} success={state.success} />

      {!isHidden && (
        <>
          <label htmlFor={`note-${postId}`} className="sr-only">
            Motivo de la retirada
          </label>
          <input
            id={`note-${postId}`}
            name="note"
            maxLength={500}
            placeholder="Motivo de la retirada"
            className="h-11 w-full rounded-xl border border-input bg-card px-3.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          />
          <FieldError
            id={`note-${postId}-error`}
            errors={state.fieldErrors?.note}
          />
        </>
      )}

      <SubmitButton
        variant={isHidden ? "outline" : "destructive"}
        size="sm"
        pendingLabel="Guardando..."
        className="justify-self-start"
      >
        {isHidden ? (
          <>
            <EyeIcon aria-hidden />
            Restituir
          </>
        ) : (
          <>
            <EyeOffIcon aria-hidden />
            Retirar
          </>
        )}
      </SubmitButton>
    </form>
  );
}
