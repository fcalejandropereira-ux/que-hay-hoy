import Link from "next/link";

import { SparklesIcon } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";

/**
 * Aviso de límite alcanzado, encima de un formulario o de una lista.
 *
 * Avisa antes de que el negocio rellene nada: descubrir el límite al pulsar
 * «Guardar», con la foto ya elegida, es la peor forma de enterarse.
 */
export function PlanLimitNotice({
  businessId,
  children,
}: {
  businessId: string;
  children: React.ReactNode;
}) {
  return (
    <Alert className="border-primary/40 bg-accent/40 text-foreground">
      <SparklesIcon className="text-marca-brasa" aria-hidden />
      <AlertDescription className="text-foreground">
        <p>{children}</p>
        <Link
          href={`/mi-negocio/${businessId}/plan`}
          className="font-medium underline underline-offset-4"
        >
          Ver el plan Pro
        </Link>
      </AlertDescription>
    </Alert>
  );
}
