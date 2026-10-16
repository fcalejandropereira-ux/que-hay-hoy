import Link from "next/link";

import { cn } from "cn";

/**
 * Un atajo: la pastilla de los filtros rápidos («Abierto ahora», «Solo
 * hoy», «Cerca de mí»). La clase sola existe para lo que no es un enlace,
 * como el botón de la ubicación.
 */
export const claseAtajo =
  "pulsable inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-card px-4 text-sm font-extrabold whitespace-nowrap text-card-foreground shadow-tarjeta ring-1 ring-border transition-colors ring-inset hover:ring-foreground/25 disabled:opacity-60";

export function Atajo({
  href,
  activo = false,
  children,
}: {
  href: string;
  activo?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={activo ? "page" : undefined}
      className={cn(
        claseAtajo,
        activo &&
          "bg-foreground text-background ring-foreground hover:ring-foreground",
      )}
    >
      {children}
    </Link>
  );
}

/** El número de un atajo. Un cero no se enseña: solo diría que no hay nada. */
export function Cuenta({ n }: { n: number | null }) {
  if (!n) return null;

  return (
    <span className="-mr-1.5 rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground tabular-nums">
      {n}
    </span>
  );
}
