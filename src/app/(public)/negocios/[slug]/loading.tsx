import {
  Cargando,
  EsqueletoCaja,
  EsqueletoTarjeta,
  EsqueletoTitulo,
} from "@/components/loading/esqueletos";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * El perfil de un negocio mientras llega: portada, logo montado sobre ella,
 * nombre, sus publicaciones y, en el ordenador, el lateral de horario y
 * dirección. Las medidas son las de `page.tsx`. Ver ADR 0035.
 */
export default function Loading() {
  return (
    <Cargando>
      <div className="mx-auto w-full max-w-6xl sm:px-6 sm:pt-6">
        <Skeleton className="h-52 rounded-none sm:h-80 sm:rounded-[2rem]" />
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0">
            <div className="relative -mt-12 size-24 rounded-3xl bg-card shadow-lg ring-4 ring-background sm:-mt-16 sm:size-32">
              <Skeleton className="size-full rounded-3xl" />
            </div>
            <Skeleton className="mt-5 h-7 w-28 rounded-full" />
            <Skeleton className="mt-3 h-10 w-4/5 rounded-xl sm:h-14" />
            <div className="mt-4 grid gap-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-5 w-64 max-w-full" />
            </div>

            <section className="mt-14">
              <EsqueletoTitulo />
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <EsqueletoTarjeta proporcion="aspect-[4/3]" />
                <EsqueletoTarjeta proporcion="aspect-[4/3]" />
              </div>
            </section>
          </div>

          <aside className="hidden content-start gap-5 lg:grid lg:pt-8">
            <EsqueletoCaja lineas={7} />
            <EsqueletoCaja lineas={2} />
          </aside>
        </div>
      </div>
    </Cargando>
  );
}
