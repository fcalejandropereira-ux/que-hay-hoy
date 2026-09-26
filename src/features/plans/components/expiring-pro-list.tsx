import Link from "next/link";

import { MessageCircleIcon } from "lucide-react";

import { whatsappUrl } from "@/features/businesses/utils";
import { formatDate } from "@/lib/datetime";

import type { ProPorVencer } from "../queries";

/**
 * Para la administración: a quién le toca renovar. Con el cobro manual
 * (ADR 0025), el dinero entra cuando alguien escribe; esta lista dice a quién.
 *
 * El correo automático ya avisa al dueño (ADR 0029). Esto es para el
 * seguimiento en persona, con el WhatsApp del negocio y el mensaje escrito.
 */
export function ExpiringProList({ items }: { items: ProPorVencer[] }) {
  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Ningún Pro termina en los próximos 14 días ni terminó en los últimos 14.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {items.map((pro) => {
        const { termino, dias } = pro;
        const fecha = formatDate(pro.endsAt);
        const cuando = termino
          ? `Terminó el ${fecha}${dias > 0 ? ` · hace ${dias} ${dias === 1 ? "día" : "días"}` : " · hoy"}`
          : `Termina el ${fecha} · en ${dias} ${dias === 1 ? "día" : "días"}`;
        const mensaje = termino
          ? `Hola, le escribimos de ¿Qué hay hoy?. El plan Pro de «${pro.businessName}» terminó el ${fecha}. ¿Quiere renovarlo?`
          : `Hola, le escribimos de ¿Qué hay hoy?. El plan Pro de «${pro.businessName}» termina el ${fecha}. ¿Quiere renovarlo?`;

        return (
          <li
            key={pro.businessId}
            className="flex flex-wrap items-center justify-between gap-3 py-3"
          >
            <div className="min-w-0">
              <Link
                href={`/admin/negocios/${pro.businessId}`}
                className="font-semibold underline-offset-4 hover:underline"
              >
                {pro.businessName}
              </Link>
              <p
                className={
                  termino
                    ? "text-sm text-destructive"
                    : "text-sm text-muted-foreground"
                }
              >
                {cuando}
              </p>
            </div>
            {pro.whatsapp && (
              <a
                href={`${whatsappUrl(pro.whatsapp)}?text=${encodeURIComponent(mensaje)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-muted"
              >
                <MessageCircleIcon className="size-4" aria-hidden />
                Escribirle
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
