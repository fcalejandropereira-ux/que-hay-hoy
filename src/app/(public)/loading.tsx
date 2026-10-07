import {
  Cargando,
  EsqueletoListado,
  EsqueletoTitulo,
} from "@/components/loading/esqueletos";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Mientras llega cualquier pantalla pública que no tenga la suya: un título,
 * la barra de búsqueda y un listado. Es la forma de `/negocios`, `/buscar`,
 * las categorías y las promociones. La portada y SOLO HOY abren con un cartel
 * y no se parecen tanto, pero lo que importa al tocar es que algo pase al
 * instante. Ver ADR 0035.
 */
export default function Loading() {
  return (
    <Cargando className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <EsqueletoTitulo grande />
      <Skeleton className="mt-7 h-14 max-w-2xl rounded-2xl" />
      <EsqueletoListado className="mt-8 sm:mt-10" />
    </Cargando>
  );
}
