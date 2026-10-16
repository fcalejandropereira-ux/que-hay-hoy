"use client";

import { useEffect } from "react";

/**
 * Manda a `/api/errores` lo que falla en el navegador (ADR 0036).
 *
 * Son los errores que el servidor no ve: un botón que revienta en un Android
 * viejo, una promesa sin `catch`. Como mucho tres por página cargada, para
 * que un error dentro de un bucle no se convierta en cien peticiones.
 */
const MAXIMO_POR_PAGINA = 3;
let enviados = 0;

/**
 * Ruido que no es nuestro: los errores de scripts de otro dominio llegan sin
 * detalle («Script error.»), los de extensiones del navegador vienen de
 * `chrome-extension://`, y el de ResizeObserver es un aviso inofensivo.
 *
 * Tampoco lo son los de las transiciones entre pantallas (ADR 0037): el
 * navegador cancela una a medias si se gira el teléfono, se cambia de
 * pestaña o se toca otro enlace antes de que acabe, y lo dice con una
 * promesa rechazada. La pantalla cambia igual; solo se pierde la animación.
 */
function esRuido(mensaje: string, archivo?: string): boolean {
  return (
    mensaje === "Script error." ||
    mensaje.startsWith("ResizeObserver loop") ||
    /^(InvalidStateError|AbortError|TimeoutError): .*transition/i.test(
      mensaje,
    ) ||
    /^(chrome|moz|safari)(-web)?-extension:/.test(archivo ?? "")
  );
}

export function enviarError(mensaje: string, digest?: string) {
  if (process.env.NODE_ENV !== "production") return;
  if (enviados >= MAXIMO_POR_PAGINA) return;
  enviados += 1;

  try {
    void fetch("/api/errores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mensaje: mensaje.slice(0, 1000) || "Error sin mensaje",
        ruta: window.location.pathname.slice(0, 300),
        digest,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Avisar de un error no puede provocar otro.
  }
}

export function ReportarErrores() {
  useEffect(() => {
    function alFallar(evento: ErrorEvent) {
      const mensaje =
        evento.error instanceof Error
          ? `${evento.error.name}: ${evento.error.message}`
          : evento.message;
      if (esRuido(mensaje, evento.filename)) return;
      enviarError(mensaje);
    }

    function alRechazar(evento: PromiseRejectionEvent) {
      const motivo = evento.reason;
      const mensaje =
        motivo instanceof Error
          ? `${motivo.name}: ${motivo.message}`
          : `Promesa rechazada: ${String(motivo)}`;
      if (esRuido(mensaje)) return;
      enviarError(mensaje);
    }

    window.addEventListener("error", alFallar);
    window.addEventListener("unhandledrejection", alRechazar);
    return () => {
      window.removeEventListener("error", alFallar);
      window.removeEventListener("unhandledrejection", alRechazar);
    };
  }, []);

  return null;
}
