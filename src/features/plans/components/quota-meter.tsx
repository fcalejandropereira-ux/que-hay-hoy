import { cn } from "@/lib/utils";

import type { PlanQuota } from "../types";

/**
 * Cuánto se ha usado de un límite.
 *
 * Sin límite no hay barra: una barra que nunca se llena no dice nada. Por
 * encima del límite —pasa al bajar de Pro a Gratis, porque no se retira
 * nada— la barra se queda llena y el texto lo explica.
 */
export function QuotaMeter({
  label,
  quota,
}: {
  label: string;
  quota: PlanQuota;
}) {
  if (quota.limit === null) {
    return (
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span>{label}</span>
        <span className="text-muted-foreground tabular-nums">
          {quota.used} · sin límite
        </span>
      </div>
    );
  }

  const lleno = quota.used >= quota.limit;
  const porcentaje = Math.min(
    100,
    (quota.used / Math.max(quota.limit, 1)) * 100,
  );

  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span>{label}</span>
        <span
          className={cn(
            "tabular-nums",
            lleno ? "font-medium" : "text-muted-foreground",
          )}
        >
          {quota.used} de {quota.limit}
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={quota.limit}
        aria-valuenow={quota.used}
      >
        <div
          className={cn(
            "h-full rounded-full",
            lleno ? "bg-primary" : "bg-primary/60",
          )}
          style={{ width: `${porcentaje}%` }}
        />
      </div>
      {quota.used > quota.limit && (
        <p className="text-xs text-muted-foreground">
          Lo que ya tienes sigue publicado. Para añadir más, baja de{" "}
          {quota.limit} o pásate a Pro.
        </p>
      )}
    </div>
  );
}
