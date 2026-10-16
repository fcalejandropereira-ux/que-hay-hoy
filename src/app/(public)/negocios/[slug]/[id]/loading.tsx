import { Cargando } from "@/components/loading/esqueletos";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Una publicación sola mientras llega: la foto a toda pantalla y la hoja
 * que sube encima. Sin esto se vería la del perfil entero, que es otra
 * forma. Ver ADR 0035.
 */
export default function Loading() {
  return (
    <Cargando className="mx-auto w-full max-w-5xl md:grid md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:gap-10 md:px-6 md:pt-8">
      <div
        data-cabecera-propia
        aria-hidden
        className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between px-3 md:hidden"
      >
        <span className="size-10 rounded-full bg-marca-papel/90 shadow-tarjeta" />
        <span className="size-10 rounded-full bg-marca-papel/90 shadow-tarjeta" />
      </div>
      <Skeleton className="aspect-[4/5] max-h-[68vh] w-full rounded-none md:aspect-square md:rounded-[2rem]" />
      <div className="relative -mt-7 grid gap-3 rounded-t-[2rem] bg-background px-4 pt-6 md:mt-0 md:px-0">
        <Skeleton className="h-11 w-48 rounded-full" />
        <Skeleton className="mt-3 h-4 w-20" />
        <Skeleton className="h-10 w-5/6 rounded-2xl" />
        <Skeleton className="mt-2 h-24 w-full rounded-[1.5rem]" />
      </div>
    </Cargando>
  );
}
