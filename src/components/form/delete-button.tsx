"use client";

import { Trash2Icon } from "lucide-react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

/**
 * Botón de borrado con confirmación del navegador.
 *
 * Si el JavaScript no ha cargado, el formulario se envía igual: es una
 * salvaguarda contra el clic accidental, no un control de seguridad. El
 * permiso real lo comprueba la Server Action y lo impone RLS.
 */
export function DeleteButton({
  confirmText,
  children,
}: {
  confirmText: string;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant="destructive"
      disabled={pending}
      onClick={(event) => {
        if (!window.confirm(confirmText)) {
          event.preventDefault();
        }
      }}
    >
      <Trash2Icon aria-hidden />
      {pending ? "Borrando..." : children}
    </Button>
  );
}
