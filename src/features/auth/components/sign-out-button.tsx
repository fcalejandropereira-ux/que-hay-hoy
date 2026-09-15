import { LogOutIcon } from "lucide-react";

import { SubmitButton } from "@/components/form/submit-button";

import { signOutAction } from "../actions";

/**
 * Cierre de sesión como formulario, no como enlace: cerrar sesión cambia el
 * estado del servidor y no debe poder dispararse con una petición GET.
 */
export function SignOutButton({
  variant = "outline",
}: {
  variant?: "outline" | "ghost";
}) {
  return (
    <form action={signOutAction}>
      <SubmitButton variant={variant} pendingLabel="Saliendo...">
        <LogOutIcon aria-hidden />
        Cerrar sesión
      </SubmitButton>
    </form>
  );
}
