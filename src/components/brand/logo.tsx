import Image from "next/image";
import { cn } from "cn";

import { siteConfig } from "@/config/site";

/**
 * La marca, en un solo sitio.
 *
 * Todo lo que enseña el logo pasa por aquí: la cabecera, el pie, la portada,
 * las pantallas de acceso y los vacíos. Si mañana cambia el archivo, cambia en
 * todas partes a la vez y nadie tiene que acordarse de once plantillas.
 *
 * El archivo que se sirve es el logo en vectores (`public/marca/logo.svg`,
 * ADR 0031): nítido a cualquier tamaño y en cualquier pantalla, también en el
 * cartel impreso. Va sin optimizar porque no hay nada que optimizar: el
 * optimizador de imágenes solo sabe convertir un SVG en un mapa de bits.
 * Ver `docs/decisions/0022-identidad-visual.md`.
 */

/** Alto en píxeles de cada tamaño. El ancho sale solo de la proporción. */
const ALTOS = {
  xs: 28,
  sm: 40,
  md: 72,
  lg: 128,
  xl: 176,
} as const;

/** Proporción del archivo original, 800 × 820. */
const PROPORCION = 800 / 820;

export type LogoSize = keyof typeof ALTOS;

export function Logo({
  size = "sm",
  className,
  priority = false,
  decorative = false,
}: {
  size?: LogoSize;
  className?: string;
  /** Solo para el logo de la portada, que es lo primero que se ve. */
  priority?: boolean;
  /**
   * Cuando el nombre ya está escrito al lado, el logo no aporta nada a quien
   * usa un lector de pantalla y repetirlo solo estorba.
   */
  decorative?: boolean;
}) {
  const alto = ALTOS[size];

  return (
    <Image
      src="/marca/logo.svg"
      unoptimized
      alt={decorative ? "" : siteConfig.name}
      width={Math.round(alto * PROPORCION)}
      height={alto}
      priority={priority}
      aria-hidden={decorative || undefined}
      className={cn("select-none", className)}
    />
  );
}

/**
 * Las tres chispas del logo, sueltas.
 *
 * Dibujadas como SVG y no recortadas de la imagen: así heredan el color del
 * tema, escalan sin pesar nada y pueden latir. Son el gesto de marca que dice
 * «esto está pasando ahora».
 *
 * Siempre decorativas: nunca son la única forma de saber algo.
 */
export function Chispas({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      focusable="false"
      className={cn("size-4 shrink-0", className)}
    >
      <g strokeLinecap="round" strokeWidth="2.6">
        <path d="M8.5 11 L11.4 3.4" stroke="var(--marca-chispa)" />
        <path d="M13.2 13.6 L18.9 8.6" stroke="var(--marca-brasa)" />
        <path d="M15.4 18.6 L22.4 16.4" stroke="var(--marca-chispa)" />
      </g>
    </svg>
  );
}

/**
 * El nombre escrito, con la tipografía de los titulares.
 *
 * Existe aparte del logo porque en la cabecera conviene que el nombre sea
 * texto de verdad: se puede seleccionar, lo lee un buscador y no depende de
 * que cargue una imagen.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-display text-[1.0625rem] leading-none font-extrabold tracking-tight",
        className,
      )}
    >
      {siteConfig.name}
    </span>
  );
}
