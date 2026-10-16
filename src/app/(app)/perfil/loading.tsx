import { Cargando, EsqueletoCaja } from "@/components/loading/esqueletos";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * «Mi perfil» mientras llega. Es una de las cinco pestañas de la barra de
 * abajo, y las otras cuatro ya tienen la suya. Ver ADR 0035.
 */
export default function Loading() {
  return (
    <Cargando className="mx-auto grid w-full max-w-2xl gap-6 px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <div>
        <Skeleton className="h-9 w-44 rounded-xl sm:h-10" />
        <Skeleton className="mt-2.5 h-4 w-72 max-w-full" />
      </div>
      <EsqueletoCaja lineas={4} />
    </Cargando>
  );
}
