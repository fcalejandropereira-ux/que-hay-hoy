"use client";

import { useState } from "react";

import { CheckIcon, Share2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Compartir un negocio o una publicación.
 *
 * En un móvil abre la hoja nativa de compartir, que es donde está WhatsApp:
 * en El Salvador, así es como de verdad viaja una promoción de un teléfono a
 * otro. Donde no hay hoja (un ordenador con Chrome, por ejemplo) copia el
 * enlace y lo dice. Y si tampoco se puede copiar, abre WhatsApp Web con el
 * texto ya escrito.
 *
 * La dirección se completa con el origen de la página y no con una variable
 * de entorno: así un enlace compartido desde una vista previa apunta a la
 * vista previa, y el de producción a producción.
 */
export function ShareButton({
  path,
  titulo,
  texto,
  etiqueta = "Compartir",
  avisoCopiado = "Enlace copiado",
  soloIcono = false,
  variant = "outline",
  size = "default",
  className,
}: {
  /** Ruta dentro del sitio, con su ancla si la tiene: `/negocios/x#p-123`. */
  path: string;
  titulo: string;
  texto: string;
  etiqueta?: string;
  /** Lo que dice el botón tras copiar, donde no hay hoja de compartir. */
  avisoCopiado?: string;
  soloIcono?: boolean;
  variant?: "outline" | "ghost" | "secondary" | "default" | "tinta";
  size?: "default" | "sm" | "lg" | "icon" | "icon-sm" | "icon-lg";
  className?: string;
}) {
  const [copiado, setCopiado] = useState(false);

  async function compartir() {
    const url = new URL(path, window.location.origin).toString();

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: titulo, text: texto, url });
        return;
      } catch (error) {
        // Cerrar la hoja sin elegir nada no es un error que haya que tratar.
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(`${texto} ${url}`);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2200);
    } catch {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(`${texto} ${url}`)}`,
        "_blank",
        "noopener,noreferrer",
      );
    }
  }

  const Icono = copiado ? CheckIcon : Share2Icon;
  const textoBoton = copiado ? avisoCopiado : etiqueta;

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={compartir}
      className={className}
      aria-label={soloIcono ? textoBoton : undefined}
      title={soloIcono ? textoBoton : undefined}
    >
      <Icono aria-hidden />
      {!soloIcono && <span>{textoBoton}</span>}
      {/* El aviso se anuncia también a quien no ve el cambio de icono. */}
      <span className="sr-only" role="status">
        {copiado ? avisoCopiado : ""}
      </span>
    </Button>
  );
}
