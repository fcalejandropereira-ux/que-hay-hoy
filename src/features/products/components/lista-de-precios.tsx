import { cn } from "cn";

import type { Product } from "../types";
import { formatPrice } from "../utils";

/**
 * La lista de precios: los productos sin foto, como en la carta de una
 * pupusería o la pizarra de una barbería. El nombre a la izquierda, el
 * precio a la derecha y los puntos de la carta en medio.
 *
 * Existe porque un catálogo de tarjetas con el hueco de la foto vacío
 * parecía una tienda a medio montar, y la mayoría de los negocios no sube
 * una foto por producto. En la carta, un producto sin foto está completo.
 */
export function ListaDePrecios({
  productos,
  titulo = "Lista de precios",
  className,
}: {
  productos: Pick<
    Product,
    "id" | "name" | "description" | "price" | "previous_price" | "is_available"
  >[];
  titulo?: string;
  className?: string;
}) {
  if (productos.length === 0) return null;

  return (
    <div
      className={cn(
        "marca-grano rounded-[1.6rem] bg-card px-5 py-4 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset sm:px-7 sm:py-6",
        className,
      )}
    >
      <h3 className="text-center font-display text-sm font-black tracking-[0.18em] text-muted-foreground uppercase">
        {titulo}
      </h3>
      <ul className="mt-2 divide-y divide-dashed divide-border">
        {productos.map((producto) => {
          const precio = formatPrice(producto.price);
          const antes = formatPrice(producto.previous_price);
          return (
            <li key={producto.id} className="py-3">
              <div className="flex items-baseline gap-2">
                <span
                  className={cn(
                    "min-w-0 font-bold",
                    !producto.is_available &&
                      "text-muted-foreground line-through",
                  )}
                >
                  {producto.name}
                </span>
                <span
                  aria-hidden
                  className="min-w-6 flex-1 -translate-y-1 border-b-2 border-dotted border-border"
                />
                {!producto.is_available ? (
                  <span className="shrink-0 text-sm font-bold text-muted-foreground">
                    Agotado
                  </span>
                ) : (
                  <span className="flex shrink-0 items-baseline gap-1.5">
                    {antes && (
                      <s className="text-sm text-muted-foreground">{antes}</s>
                    )}
                    <span className="font-display text-lg font-black tabular-nums">
                      {precio ?? "Consultar"}
                    </span>
                  </span>
                )}
              </div>
              {producto.description && (
                <p className="mt-0.5 pr-16 text-sm text-muted-foreground">
                  {producto.description}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
