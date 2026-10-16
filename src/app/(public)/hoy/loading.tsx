import { Cargando, EsqueletoBoleto } from "@/components/loading/esqueletos";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * «Solo hoy» mientras llega: la cabecera de noche con la hoja pequeña y la
 * agenda en boletos. Ver ADR 0035.
 */
export default function Loading() {
  return (
    <Cargando>
      <div
        data-noche-arriba
        className="dark marca-grano bg-background text-foreground"
      >
        <div className="mx-auto grid w-full max-w-6xl grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-5 px-4 pt-5 pb-8 sm:grid-cols-[10rem_minmax(0,1fr)] sm:px-6 sm:pt-10 sm:pb-12">
          <Skeleton className="aspect-[4/5] w-full -rotate-3 rounded-[1.1rem]" />
          <div className="grid gap-3">
            <Skeleton className="h-12 w-40 rounded-2xl sm:h-16 sm:w-72" />
            <Skeleton className="h-5 w-48 max-w-full" />
          </div>
        </div>
      </div>
      <div className="mx-auto grid w-full max-w-6xl gap-3 px-4 pt-7 sm:px-6 lg:max-w-3xl lg:pt-12">
        {Array.from({ length: 4 }, (_, i) => (
          <EsqueletoBoleto key={i} />
        ))}
      </div>
    </Cargando>
  );
}
