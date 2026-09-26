"use client";

import { useEffect, useState } from "react";

import { tiempoRestante } from "../utils";

/**
 * «Termina en 2 h 14 min», al día mientras la página esté abierta.
 *
 * El servidor pinta la primera versión (`inicial`) y el navegador la
 * actualiza cada medio minuto. Empezar por el texto del servidor y no por
 * `Date.now()` evita que React se queje de que el HTML no coincide cuando el
 * minuto cambia entre el render y la hidratación.
 */
export function Countdown({
  hasta,
  inicial,
}: {
  hasta: string;
  inicial: string | null;
}) {
  const [restante, setRestante] = useState(inicial);

  useEffect(() => {
    const actualizar = () => setRestante(tiempoRestante(hasta));
    actualizar();
    const id = window.setInterval(actualizar, 30_000);
    return () => window.clearInterval(id);
  }, [hasta]);

  return <>{restante ? `Termina en ${restante}` : "Terminó"}</>;
}
