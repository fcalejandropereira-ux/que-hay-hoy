"use client";

import { useState } from "react";

import {
  ExternalLinkIcon,
  LoaderCircleIcon,
  LocateFixedIcon,
} from "lucide-react";

import { FieldError } from "@/components/form/field-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { siteConfig } from "@/config/site";
import {
  distanceMeters,
  extraerCoordenadas,
  formatDistance,
  parseCoordinates,
} from "@/lib/geo";

/** Más lejos que esto del centro, probablemente no es el local. */
const LEJOS_DEL_CENTRO_M = 30_000;

/** Por debajo de esto, la posición del teléfono vale como la del local. */
const PRECISION_BUENA_M = 50;

type Aviso = { tono: "bien" | "ojo"; texto: string } | null;

/**
 * Latitud y longitud del negocio, pensadas para rellenarse desde el móvil.
 *
 * Antes el panel pedía hacer clic derecho en Google Maps, que en un teléfono
 * no existe, y casi nadie las rellenaba; sin ellas «Cerca de mí» no encuentra
 * al negocio (ADR 0016). Ahora hay tres caminos, del más fácil al más
 * manual:
 *
 * 1. **«Usar mi ubicación actual»**, desde el local. Con alta precisión: aquí
 *    sí importa el portal, al revés que con el visitante (`NearbyButton`).
 * 2. **Pegar** en cualquiera de los dos cuadros los números de Google Maps o
 *    la dirección de la página: se reparten solos (`extraerCoordenadas`).
 * 3. Escribirlos a mano, como antes.
 *
 * Y siempre, «Comprobar en Google Maps» para ver dónde cae el alfiler antes
 * de guardar. Sin librería de mapas, por la misma razón que el ADR 0016.
 */
export function UbicacionFields({
  defaultLatitude,
  defaultLongitude,
  errors,
}: {
  defaultLatitude: number | null;
  defaultLongitude: number | null;
  errors?: { latitude?: string[]; longitude?: string[] };
}) {
  const [lat, setLat] = useState(defaultLatitude?.toString() ?? "");
  const [lng, setLng] = useState(defaultLongitude?.toString() ?? "");
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);

  const punto = parseCoordinates(lat || undefined, lng || undefined);
  const lejos =
    punto && distanceMeters(siteConfig.city.center, punto) > LEJOS_DEL_CENTRO_M
      ? distanceMeters(siteConfig.city.center, punto)
      : null;

  function poner(nueva: { lat: number; lng: number }) {
    // Seis decimales: unos 10 cm. Más es ruido del GPS.
    setLat(nueva.lat.toFixed(6));
    setLng(nueva.lng.toFixed(6));
  }

  function usarMiUbicacion() {
    if (!("geolocation" in navigator)) {
      setAviso({
        tono: "ojo",
        texto: "Este navegador no da la ubicación. Escríbela a mano.",
      });
      return;
    }

    setBuscando(true);
    setAviso(null);

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBuscando(false);
        poner({ lat: coords.latitude, lng: coords.longitude });
        const metros = Math.round(coords.accuracy);
        setAviso(
          metros <= PRECISION_BUENA_M
            ? {
                tono: "bien",
                texto: `Listo, con una precisión de unos ${metros} m. Compruébala y guarda.`,
              }
            : {
                tono: "ojo",
                texto: `La precisión es de unos ${metros} m. Si no estás en el local o el GPS está apagado, puede no ser exacta: compruébala antes de guardar.`,
              },
        );
      },
      (error) => {
        setBuscando(false);
        setAviso({
          tono: "ojo",
          texto:
            error.code === error.PERMISSION_DENIED
              ? "El navegador no nos dejó ver tu ubicación. Permítela en sus ajustes, o pega aquí los números de Google Maps."
              : "No se pudo saber dónde estás. Prueba otra vez cerca de una ventana, o pega los números de Google Maps.",
        });
      },
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    );
  }

  function alPegar(event: React.ClipboardEvent<HTMLInputElement>) {
    const texto = event.clipboardData.getData("text");
    const encontrado = extraerCoordenadas(texto);

    if (encontrado) {
      event.preventDefault();
      poner(encontrado);
      setAviso({
        tono: "bien",
        texto: "Coordenadas puestas. Compruébalas y guarda.",
      });
    } else if (/goo\.gl|maps\.app/.test(texto)) {
      event.preventDefault();
      setAviso({
        tono: "ojo",
        texto:
          "Ese enlace corto no trae las coordenadas. Ábrelo, mantén pulsado tu local en el mapa y copia los dos números que salen arriba.",
      });
    }
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={usarMiUbicacion}
          disabled={buscando}
          className="justify-self-start"
        >
          {buscando ? (
            <LoaderCircleIcon className="animate-spin" aria-hidden />
          ) : (
            <LocateFixedIcon aria-hidden />
          )}
          {buscando ? "Buscando…" : "Usar mi ubicación actual"}
        </Button>
        <p className="text-sm text-muted-foreground">
          Hazlo desde el local, con el GPS del teléfono encendido.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="latitude">Latitud</Label>
          <Input
            id="latitude"
            name="latitude"
            inputMode="decimal"
            value={lat}
            onChange={(event) => setLat(event.target.value)}
            onPaste={alPegar}
            placeholder="13.4833"
            aria-describedby="ubicacion-ayuda"
          />
          <FieldError id="latitude-error" errors={errors?.latitude} />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="longitude">Longitud</Label>
          <Input
            id="longitude"
            name="longitude"
            inputMode="decimal"
            value={lng}
            onChange={(event) => setLng(event.target.value)}
            onPaste={alPegar}
            placeholder="-88.1833"
            aria-describedby="ubicacion-ayuda"
          />
          <FieldError id="longitude-error" errors={errors?.longitude} />
        </div>
      </div>

      <div aria-live="polite" className="grid gap-2 text-sm">
        {aviso && (
          <p
            className={
              aviso.tono === "bien"
                ? "font-medium text-foreground"
                : "font-medium text-destructive"
            }
          >
            {aviso.texto}
          </p>
        )}
        {lejos !== null && (
          <p className="font-medium text-destructive">
            Ese punto queda {formatDistance(lejos)} del centro de{" "}
            {siteConfig.city.name}. ¿Seguro que es tu local? Revisa que la
            latitud y la longitud no estén al revés.
          </p>
        )}
        {punto && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${punto.lat},${punto.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 justify-self-start font-semibold underline underline-offset-2"
          >
            Comprobar en Google Maps
            <ExternalLinkIcon className="size-3.5" aria-hidden />
          </a>
        )}
      </div>

      <p id="ubicacion-ayuda" className="text-sm text-muted-foreground">
        Con la ubicación, la gente te encuentra con «Cerca de mí». Si no estás
        en el local: en Google Maps, mantén pulsado tu local, copia los dos
        números que salen arriba y pégalos aquí. También vale la dirección de la
        página de Google Maps.
      </p>
    </div>
  );
}
