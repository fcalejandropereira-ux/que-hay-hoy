import { Cargando, EsqueletoTarjeta } from "@/components/loading/esqueletos";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Una publicación sola mientras llega: el enlace de vuelta y su tarjeta.
 * Sin esto se vería la del perfil entero, que es otra forma. Ver ADR 0035.
 */
export default function Loading() {
  return (
    <Cargando className="mx-auto grid w-full max-w-xl gap-6 px-4 pt-6 pb-10 sm:px-6 sm:pt-10">
      <Skeleton className="h-5 w-48" />
      <EsqueletoTarjeta proporcion="aspect-[4/3]" />
    </Cargando>
  );
}
