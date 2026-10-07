import { cn } from "cn";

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
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">Cargando…</span>
      {children}
    </div>
  );
}

/** Lo que dibuja `SectionTitle`: la barra ámbar, el título y la entradilla. */
export function EsqueletoTitulo({
  grande = false,
  conLead = true,
}: {
  grande?: boolean;
  conLead?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden
          className={cn(
            "shrink-0 rounded-full bg-marca-ambar/60",
            grande ? "h-9 w-2 sm:h-12" : "h-6 w-1.5 sm:h-7",
          )}
        />
        <Skeleton
          className={cn(
            "rounded-xl",
            grande ? "h-9 w-48 sm:h-12 sm:w-72" : "h-7 w-40 sm:w-56",
          )}
        />
      </div>
      {conLead && <Skeleton className="mt-3 h-5 w-64 max-w-full sm:w-96" />}
    </div>
  );
}

/** Una fila de `BusinessCard` (variante «fila»): logo, nombre y detalle. */
export function EsqueletoFila() {
  return (
    <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-3">
      <Skeleton className="size-16 shrink-0 rounded-2xl" />
      <div className="grid flex-1 gap-2">
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-4 w-2/5" />
      </div>
    </div>
  );
}

/** Una tarjeta con portada, como las de negocios y publicaciones. */
export function EsqueletoTarjeta({
  proporcion = "aspect-[16/9]",
}: {
  proporcion?: string;
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card">
      <Skeleton className={cn("rounded-none", proporcion)} />
      <div className="grid gap-2.5 p-4">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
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
      <div className="grid gap-3 sm:hidden">
        {Array.from({ length: 5 }, (_, i) => (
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
    <div className="grid gap-3 rounded-3xl border border-border bg-card p-5">
      <Skeleton className="h-5 w-1/3" />
      {Array.from({ length: lineas }, (_, i) => (
        <Skeleton key={i} className={cn("h-4", i % 2 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}
