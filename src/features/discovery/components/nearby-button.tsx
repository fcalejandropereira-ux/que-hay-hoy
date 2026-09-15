"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { LoaderCircleIcon, NavigationIcon } from "lucide-react";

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
 * Si no hay permiso no hay plan B ni selector de zona: no existen zonas
 * definidas de San Miguel y inventarlas sería peor que el buscador.
 */
export function NearbyButton({ className }: { className?: string }) {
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

  return (
    <div className={className}>
      <Button
        type="button"
        variant="outline"
        size="lg"
        onClick={pedirUbicacion}
        disabled={estado === "pidiendo"}
      >
        {estado === "pidiendo" ? (
          <LoaderCircleIcon className="animate-spin" aria-hidden />
        ) : (
          <NavigationIcon aria-hidden />
        )}
        {estado === "pidiendo" ? "Buscando..." : "Ver lo que tengo cerca"}
      </Button>

      {MENSAJE[estado] && (
        <p className="mt-2 text-sm text-muted-foreground" role="status">
          {MENSAJE[estado]}
        </p>
      )}
    </div>
  );
}
