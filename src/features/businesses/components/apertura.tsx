import { cn } from "cn";

import { estadoApertura, type Tramo } from "../apertura";

/**
 * El estado del negocio ahora mismo: un punto de color y dos frases cortas.
 *
 * El verde solo significa «abierto» y la chispa solo «termina hoy», así que
 * «cierra pronto» no es rojo: es brasa, el naranja del logo, que avisa sin
 * alarmar. Sin horarios no se pinta nada — inventar un «cerrado» sería peor
 * que callarse.
 *
 * Se calcula en el servidor al pedir la página, que ya es dinámica: lo que se
 * ve es lo que es a esa hora.
 */
export function EstadoApertura({
  tramos,
  className,
  compacto = false,
}: {
  tramos: Tramo[] | null | undefined;
  className?: string;
  /** Solo la primera frase, para las tarjetas de un listado. */
  compacto?: boolean;
}) {
  const estado = estadoApertura(tramos);
  if (estado.tipo === "sin-horario") return null;

  const abierto = estado.tipo === "abierto";
  const pronto = abierto && estado.pronto;

  const titulo = abierto
    ? pronto
      ? "Cierra pronto"
      : "Abierto ahora"
    : "Cerrado";

  const detalle = abierto
    ? `Cierra ${estado.cierra}`
    : estado.abre
      ? `Abre ${estado.abre}`
      : null;

  return (
    <span
      className={cn(
        "inline-flex min-w-0 items-center gap-1.5 text-sm",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-2 shrink-0 rounded-full",
          abierto
            ? pronto
              ? "bg-marca-brasa"
              : "bg-abierto"
            : "bg-muted-foreground/50",
        )}
      />
      <span
        className={cn(
          "font-semibold whitespace-nowrap",
          abierto && !pronto ? "text-abierto" : "text-foreground",
        )}
      >
        {titulo}
      </span>
      {detalle && !compacto && (
        <span className="truncate text-muted-foreground">· {detalle}</span>
      )}
    </span>
  );
}
