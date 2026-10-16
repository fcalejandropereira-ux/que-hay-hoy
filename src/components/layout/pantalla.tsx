import { ViewTransition } from "react";

import { cn } from "cn";

/**
 * Una pantalla, con su forma de entrar y de irse.
 *
 * Lo que va dentro es lo que cambia al navegar; la cabecera y la barra de
 * abajo se quedan quietas (ver «Transiciones entre pantallas» en
 * `globals.css`). Sin tipo, la pantalla nueva sube un poco y la vieja se
 * desvanece deprisa; con `avanza` (entrar en un negocio, en una publicación)
 * llega desde la derecha, y con `vuelve`, desde la izquierda. Los tipos los
 * pone el enlace: `<Link transitionTypes={["avanza"]}>`.
 *
 * Va en cada `page.tsx` y no en el layout: un layout no se desmonta al
 * navegar y nunca «entraría».
 */
export function Pantalla({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <ViewTransition
      enter={{ avanza: "avanza", vuelve: "vuelve", default: "entra" }}
      exit={{ avanza: "avanza", vuelve: "vuelve", default: "sale" }}
      default="none"
    >
      <div className={cn("flex flex-1 flex-col", className)}>{children}</div>
    </ViewTransition>
  );
}

/**
 * La pantalla de carga: se va deprisa cuando llega el contenido, y el
 * contenido sube en su sitio.
 */
export function PantallaDeCarga({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <ViewTransition exit="hueco-sale" default="none">
      <div className={className}>{children}</div>
    </ViewTransition>
  );
}
