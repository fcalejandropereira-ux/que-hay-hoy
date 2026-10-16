"use client";

import { useEffect } from "react";

/**
 * Apunta que la hoja de hoy ya se arrancó, para que al volver a Inicio no
 * se arranque otra vez. Es una cookie y no `localStorage` porque quien
 * decide si pintar la hoja de ayer es el servidor: así no hay parpadeo.
 */
export function MarcarHoja({ dia, cookie }: { dia: string; cookie: string }) {
  useEffect(() => {
    document.cookie = `${cookie}=${dia}; path=/; max-age=${60 * 60 * 48}; samesite=lax`;
  }, [dia, cookie]);

  return null;
}
