import { Cargando, EsqueletoCaja } from "@/components/loading/esqueletos";
import { Skeleton } from "@/components/ui/skeleton";

/** La administración mientras llega: título y cajas. Ver ADR 0035. */
export default function Loading() {
  return (
    <Cargando className="mx-auto grid w-full max-w-4xl gap-6 px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <div>
        <Skeleton className="h-9 w-64 rounded-xl sm:h-10" />
        <Skeleton className="mt-2.5 h-5 w-80 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <EsqueletoCaja lineas={2} />
        <EsqueletoCaja lineas={2} />
      </div>
      <EsqueletoCaja lineas={5} />
    </Cargando>
  );
}
