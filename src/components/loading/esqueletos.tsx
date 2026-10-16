import { cn } from "cn";

import { PantallaDeCarga } from "@/components/layout/pantalla";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Las piezas de las pantallas de carga (`loading.tsx`).
 *
 * Una pantalla de carga tiene la forma de la página que viene —el mismo
 * ancho, el título donde va el título, las tarjetas donde van las tarjetas—
 * para que al llegar el contenido nada salte. Y existe por el móvil con
 * datos lentos: sin ella, al tocar un enlace no pasa nada durante uno o dos
 * segundos y la gente vuelve a tocar o cree que la web no funciona.
 *
 * Al llegar el contenido, la plantilla se va deprisa y el contenido sube en
 * su sitio (`PantallaDeCarga`, ADR 0037).
 *
 * Ver ADR 0035.
 */

/** El contenedor: anuncia «Cargando» una vez a los lectores de pantalla. */
export function Cargando({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <PantallaDeCarga className="flex flex-1 flex-col">
      <div role="status" aria-live="polite" className={className}>
        <span className="sr-only">Cargando…</span>
        {children}
      </div>
    </PantallaDeCarga>
  );
}

/** Lo que dibuja `SectionTitle`: el título y la entradilla. */
export function EsqueletoTitulo({
  grande = false,
  conLead = true,
}: {
  grande?: boolean;
  conLead?: boolean;
}) {
  return (
    <div>
      <Skeleton
        className={cn(
          "rounded-2xl",
          grande ? "h-11 w-56 sm:h-14 sm:w-80" : "h-8 w-44 sm:w-56",
        )}
      />
      {conLead && <Skeleton className="mt-3 h-5 w-64 max-w-full sm:w-96" />}
    </div>
  );
}

/** Una fila de `BusinessCard` (variante «fila»): logo, nombre y detalle. */
export function EsqueletoFila() {
  return (
    <div className="flex items-center gap-3.5 rounded-[1.35rem] bg-card p-2.5 shadow-tarjeta ring-1 ring-border/60 ring-inset">
      <Skeleton className="size-[3.75rem] shrink-0 rounded-2xl" />
      <div className="grid flex-1 gap-2">
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-4 w-2/5" />
      </div>
    </div>
  );
}

/** Una tarjeta con portada, como las de negocios y publicaciones. */
export function EsqueletoTarjeta({
  proporcion = "aspect-[16/10]",
}: {
  proporcion?: string;
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-[1.6rem] bg-card shadow-tarjeta ring-1 ring-border/60 ring-inset">
      <Skeleton className={cn("m-1.5 mb-0 rounded-[1.25rem]", proporcion)} />
      <div className="grid gap-2.5 p-4">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  );
}

/** Un boleto de la agenda: el talón y dos líneas. */
export function EsqueletoBoleto() {
  return (
    <div className="boleto grid grid-cols-[5.75rem_minmax(0,1fr)] rounded-[1.35rem] bg-card">
      <div className="flex flex-col items-center justify-center gap-1.5 py-4">
        <Skeleton className="h-6 w-12" />
        <Skeleton className="h-3 w-8" />
      </div>
      <div className="grid content-center gap-2 py-4 pr-4 pl-5">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-5 w-4/5" />
      </div>
    </div>
  );
}

/**
 * Un listado: filas en el móvil y tarjetas en cuanto hay sitio, igual que
 * `/negocios`.
 */
export function EsqueletoListado({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="grid gap-2.5 sm:hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <EsqueletoFila key={i} />
        ))}
      </div>
      <div className="hidden gap-5 sm:grid sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <EsqueletoTarjeta key={i} />
        ))}
      </div>
    </div>
  );
}

/** Una caja del panel: un título y unas líneas. */
export function EsqueletoCaja({ lineas = 3 }: { lineas?: number }) {
  return (
    <div className="grid gap-3 rounded-[1.6rem] bg-card p-5 shadow-tarjeta ring-1 ring-border/60 ring-inset">
      <Skeleton className="h-5 w-1/3" />
      {Array.from({ length: lineas }, (_, i) => (
        <Skeleton key={i} className={cn("h-4", i % 2 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}
