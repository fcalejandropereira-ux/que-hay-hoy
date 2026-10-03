"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { LoaderCircleIcon, NavigationIcon } from "lucide-react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { roundCoordinate } from "@/lib/geo";

type Estado = "inicial" | "pidiendo" | "denegado" | "sinUbicacion";

const MENSAJE: Partial<Record<Estado, string>> = {
  denegado:
    "No diste permiso de ubicación. Puedes activarlo en los ajustes del navegador.",
  sinUbicacion: "No pudimos obtener tu ubicación. Inténtalo de nuevo.",
};

/**
 * Pide la ubicación del navegador y lleva al directorio ordenado por cercanía.
 *
 * Dos decisiones deliberadas:
 *
 * · **Se pide al pulsar, nunca al cargar la página.** Un permiso que salta
 *   solo se deniega, y una denegación en Chrome es difícil de revertir para
 *   quien no sabe dónde mirar.
 * · **Las coordenadas se redondean a tres decimales** (unos 110 metros) antes
 *   de ponerlas en la URL, donde acaban en el historial y en los registros del
 *   servidor. Basta para ordenar por cercanía y no señala el portal de nadie.
 *
 * `chip` es la forma de pastilla que usa la portada junto a los otros atajos.
 */
export function NearbyButton({
  className,
  variante = "boton",
}: {
  className?: string;
  variante?: "boton" | "chip";
}) {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>("inicial");

  function pedirUbicacion() {
    if (!("geolocation" in navigator)) {
      setEstado("sinUbicacion");
      return;
    }

    setEstado("pidiendo");

    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        const lat = roundCoordinate(posicion.coords.latitude);
        const lng = roundCoordinate(posicion.coords.longitude);
        router.push(`/negocios?lat=${lat}&lng=${lng}`);
      },
      (error) => {
        setEstado(
          error.code === error.PERMISSION_DENIED ? "denegado" : "sinUbicacion",
        );
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }

  const icono =
    estado === "pidiendo" ? (
      <LoaderCircleIcon className="size-4 animate-spin" aria-hidden />
    ) : (
      <NavigationIcon className="size-4" aria-hidden />
    );
  const texto = estado === "pidiendo" ? "Buscando…" : "Cerca de mí";

  return (
    <div className={cn(variante === "chip" && "contents", className)}>
      {variante === "chip" ? (
        <button
          type="button"
          onClick={pedirUbicacion}
          disabled={estado === "pidiendo"}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-foreground/15 bg-card px-4 text-sm font-semibold transition-[border-color,box-shadow,translate] duration-150 hover:-translate-x-px hover:-translate-y-px hover:border-foreground hover:shadow-[2px_3px_0_var(--foreground)] disabled:opacity-60 motion-reduce:transition-none"
        >
          {icono}
          {texto}
        </button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={pedirUbicacion}
          disabled={estado === "pidiendo"}
        >
          {icono}
          {estado === "pidiendo" ? "Buscando…" : "Ver lo que tengo cerca"}
        </Button>
      )}

      {MENSAJE[estado] && (
        <p
          className="mt-2 w-full basis-full text-sm text-muted-foreground"
          role="status"
        >
          {MENSAJE[estado]}
        </p>
      )}
    </div>
  );
}
