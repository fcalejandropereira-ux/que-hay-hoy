"use client";

import { Loader2Icon } from "lucide-react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

/**
 * Botón de envío que se deshabilita mientras la Server Action está en curso.
 *
 * Lee el estado del formulario que lo contiene con `useFormStatus`, así que no
 * hay que pasarle nada ni duplicar estado en cada pantalla.
 */
export function SubmitButton({
  children,
  pendingLabel,
  ...props
}: React.ComponentProps<typeof Button> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} {...props}>
      {pending ? (
        <>
          <Loader2Icon className="animate-spin" aria-hidden />
          {pendingLabel ?? "Enviando..."}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
