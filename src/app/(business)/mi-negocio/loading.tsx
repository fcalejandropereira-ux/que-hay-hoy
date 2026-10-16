import { Cargando, EsqueletoFila } from "@/components/loading/esqueletos";
import { Skeleton } from "@/components/ui/skeleton";

/** «Mis negocios» mientras llega: el título y la lista. Ver ADR 0035. */
export default function Loading() {
  return (
    <Cargando className="mx-auto w-full max-w-3xl px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <Skeleton className="h-9 w-56 rounded-xl sm:h-10" />
      <Skeleton className="mt-2.5 h-5 w-72 max-w-full" />
      <div className="mt-8 grid gap-3">
        <EsqueletoFila />
        <EsqueletoFila />
      </div>
    </Cargando>
  );
}
