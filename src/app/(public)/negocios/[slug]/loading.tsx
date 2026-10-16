import {
  Cargando,
  EsqueletoCaja,
  EsqueletoTarjeta,
} from "@/components/loading/esqueletos";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * El perfil de un negocio mientras llega: la portada a toda pantalla, la
 * hoja que sube encima con el logo, el nombre, las pestañas y sus
 * publicaciones; en el ordenador, el lateral de horario y dirección. Las
 * medidas son las de `page.tsx`. Ver ADR 0035.
 */
export default function Loading() {
  return (
    <Cargando>
      <div
        data-cabecera-propia
        aria-hidden
        className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between px-3 md:hidden"
      >
        <span className="size-10 rounded-full bg-marca-papel/90 shadow-tarjeta" />
        <span className="size-10 rounded-full bg-marca-papel/90 shadow-tarjeta" />
      </div>
      <div className="md:mx-auto md:w-full md:max-w-6xl md:px-6 md:pt-6">
        <Skeleton className="h-[20rem] rounded-none md:h-80 md:rounded-[2rem]" />
      </div>

      <div className="relative -mt-7 rounded-t-[2rem] bg-background md:mt-0">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="grid gap-x-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="min-w-0">
              <div className="relative -mt-12 size-24 rounded-[1.6rem] bg-card ring-4 ring-background sm:-mt-16 sm:size-32">
                <Skeleton className="size-full rounded-[1.6rem]" />
              </div>
              <Skeleton className="mt-4 h-7 w-36 rounded-full" />
              <Skeleton className="mt-3 h-11 w-4/5 rounded-2xl sm:h-14" />
              <div className="mt-4 grid gap-2">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-5 w-64 max-w-full" />
              </div>
              <Skeleton className="mt-7 h-12 w-full rounded-none" />
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <EsqueletoTarjeta proporcion="aspect-[4/3]" />
                <EsqueletoTarjeta proporcion="aspect-[4/3]" />
              </div>
            </div>

            <aside className="hidden content-start gap-4 lg:grid lg:pt-8">
              <EsqueletoCaja lineas={7} />
              <EsqueletoCaja lineas={2} />
            </aside>
          </div>
        </div>
      </div>
    </Cargando>
  );
}
