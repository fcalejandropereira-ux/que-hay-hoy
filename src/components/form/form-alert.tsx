import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";

/**
 * Mensaje general del formulario: error de credenciales, límite de envíos o
 * confirmación de una acción que no navega a otra pantalla.
 */
export function FormAlert({
  error,
  success,
}: {
  error?: string;
  success?: string;
}) {
  if (!error && !success) return null;

  return (
    <Alert variant={error ? "destructive" : "default"}>
      {error ? (
        <CircleAlertIcon aria-hidden />
      ) : (
        <CircleCheckIcon aria-hidden />
      )}
      <AlertDescription>{error ?? success}</AlertDescription>
    </Alert>
  );
}
