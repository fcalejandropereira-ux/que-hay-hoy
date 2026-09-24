import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/datetime";

import type { Subscription } from "../types";
import { PAYMENT_METHOD_LABEL, formatUsd, subscriptionState } from "../utils";
import { VoidSubscriptionForm } from "./void-subscription-form";

/**
 * Historial de pagos. La misma lista para el negocio y para la
 * administración; solo la administración ve el botón de anular.
 */
export function SubscriptionList({
  subscriptions,
  canVoid = false,
}: {
  subscriptions: Subscription[];
  canVoid?: boolean;
}) {
  if (subscriptions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Todavía no hay pagos registrados.
      </p>
    );
  }

  return (
    <ul className="grid gap-4">
      {subscriptions.map((sub) => {
        const estado = subscriptionState(sub);
        const anulado = estado === "anulado";

        return (
          <li
            key={sub.id}
            className="grid gap-2 border-b border-border pb-4 last:border-0 last:pb-0"
          >
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className={anulado ? "line-through" : "font-medium"}>
                {formatDate(sub.starts_at)} — {formatDate(sub.ends_at)}
              </span>
              {estado === "en-curso" && <Badge variant="marca">En curso</Badge>}
              {estado === "futuro" && (
                <Badge variant="outline">Por venir</Badge>
              )}
              {anulado && <Badge variant="secondary">Anulado</Badge>}
            </div>

            <p className="text-sm text-muted-foreground">
              {formatUsd(Number(sub.amount))} ·{" "}
              {PAYMENT_METHOD_LABEL[sub.payment_method]}
              {sub.note ? ` · «${sub.note}»` : ""}
            </p>

            {anulado && sub.void_note && (
              <p className="text-sm text-muted-foreground">
                Motivo de la anulación: «{sub.void_note}»
              </p>
            )}

            {canVoid && !anulado && (
              <VoidSubscriptionForm subscriptionId={sub.id} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
