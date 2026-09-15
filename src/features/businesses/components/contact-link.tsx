"use client";

import type { ComponentProps } from "react";

import type { ContactMethod } from "@/features/analytics/types";

/**
 * Enlace de contacto que además deja constancia de que se pulsó.
 *
 * Es cliente por una sola razón: necesita un `onClick`. Todo lo demás —
 * validar, decidir si el negocio es visible, escribir la fila — pasa en el
 * servidor.
 *
 * `keepalive` es lo que hace que funcione: sin él, el navegador cancela la
 * petición en cuanto empieza a irse a WhatsApp, y el clic más valioso del
 * producto sería justo el que no se mide.
 *
 * Si la petición falla, el enlace sigue funcionando igual. La analítica nunca
 * se interpone entre alguien y el negocio al que quiere escribir.
 */
export function ContactLink({
  businessId,
  method,
  children,
  ...props
}: ComponentProps<"a"> & {
  businessId: string;
  method: ContactMethod;
}) {
  function registrar() {
    void fetch("/api/eventos/contacto", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, method }),
      keepalive: true,
    }).catch(() => {});
  }

  return (
    <a {...props} onClick={registrar}>
      {children}
    </a>
  );
}
