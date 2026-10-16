import { Cargando, EsqueletoCaja } from "@/components/loading/esqueletos";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * El panel de un negocio mientras llega: la vuelta, quién es y unas cajas.
 *
 * Vale también para sus subpantallas (publicaciones, productos, editar…):
 * ninguna tiene la suya, y todas abren con la misma cabecera. Ver ADR 0035.
 */
export default function Loading() {
  return (
    <Cargando className="mx-auto w-full max-w-6xl px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <Skeleton className="h-5 w-32" />
      <div className="mt-5 flex items-center gap-5">
        <Skeleton className="size-20 shrink-0 rounded-3xl" />
        <div className="grid flex-1 gap-2.5">
          <Skeleton className="h-6 w-40 rounded-full" />
          <Skeleton className="h-9 w-3/5 rounded-xl" />
        </div>
      </div>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <EsqueletoCaja />
        <EsqueletoCaja />
        <EsqueletoCaja />
        <EsqueletoCaja />
      </div>
    </Cargando>
  );
}
