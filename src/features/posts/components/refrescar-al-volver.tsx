"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Vuelve a pedir la página al servidor cuando alguien regresa a ella tras un
 * rato fuera: cambió de aplicación, bloqueó el teléfono, se fue a otra
 * pestaña.
 *
 * «Solo hoy» cambia con el reloj. El aviso de cada tarjeta ya se actualiza
 * solo, pero lo que terminó sigue ahí y lo que empieza no sube de sección
 * hasta que se recarga. Se hace **solo al volver**, nunca mientras se lee:
 * una tarjeta que cambia de sitio bajo el dedo es peor que una que llega un
 * poco tarde.
 */
export function RefrescarAlVolver({
  trasMinutos = 3,
}: {
  trasMinutos?: number;
}) {
  const router = useRouter();

  useEffect(() => {
    let desde: number | null = null;

    function alCambiar() {
      if (document.visibilityState === "hidden") {
        desde = Date.now();
        return;
      }
      if (desde !== null && Date.now() - desde >= trasMinutos * 60_000) {
        router.refresh();
      }
      desde = null;
    }

    document.addEventListener("visibilitychange", alCambiar);
    return () => document.removeEventListener("visibilitychange", alCambiar);
  }, [router, trasMinutos]);

  return null;
}
