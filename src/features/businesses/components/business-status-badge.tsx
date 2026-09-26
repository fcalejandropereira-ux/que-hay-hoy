import { BadgeCheckIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import type { BusinessStatus } from "../types";
import { BUSINESS_STATUS_LABEL } from "../utils";

/**
 * Estado y verificación son cosas distintas y se muestran por separado:
 * un negocio puede estar publicado sin verificar, o verificado y suspendido.
 */
export function BusinessStatusBadge({ status }: { status: BusinessStatus }) {
  const variant =
    status === "approved"
      ? "default"
      : status === "pending"
        ? "secondary"
        : "destructive";

  return <Badge variant={variant}>{BUSINESS_STATUS_LABEL[status]}</Badge>;
}

export function VerifiedBadge({ compacto = false }: { compacto?: boolean }) {
  // En una fila apretada basta el sello; el texto sigue ahí para un lector de
  // pantalla y en el `title` para quien pase el puntero por encima.
  if (compacto) {
    return (
      <span title="Negocio verificado por la plataforma" className="shrink-0">
        <BadgeCheckIcon className="size-4 text-marca-brasa" aria-hidden />
        <span className="sr-only">Verificado</span>
      </span>
    );
  }

  return (
    <Badge variant="secondary" title="Negocio verificado por la plataforma">
      <BadgeCheckIcon className="text-marca-brasa" aria-hidden />
      Verificado
    </Badge>
  );
}
