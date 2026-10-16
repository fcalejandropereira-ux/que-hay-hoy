import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LayoutGridIcon } from "lucide-react";

import { Atajo, Cuenta } from "@/components/brand/atajo";
import { SectionTitle } from "@/components/brand/section-title";
import { SeeAllLink } from "@/components/brand/see-all-link";
import { Pantalla } from "@/components/layout/pantalla";
import { siteConfig } from "@/config/site";
import {
  BusinessCard,
  estaAbierto,
  getApprovedBusinesses,
  getNearbyBusinesses,
} from "@/features/businesses";
import { NearbyButton, SearchForm } from "@/features/discovery";
import { parseCoordinates } from "@/lib/geo";

export const metadata: Metadata = {
  title: "Negocios",
  description: `Negocios de ${siteConfig.city.name} publicados en ${siteConfig.name}.`,
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Radio del listado por cercanía. 3 km cubre San Miguel de punta a punta. */
const RADIO_M = 3000;

/**
 * El directorio.
 *
 * Tres formas de mirarlo, y la URL dice cuál: todos, **abiertos ahora**
 * (`?abierto=1`) o por cercanía (`?lat=&lng=`). Son enlaces normales, así que
 * se pueden compartir y el botón de atrás funciona.
 *
 * «Abiertos ahora» se filtra aquí con los horarios que ya viajan con cada
 * negocio: no hace falta una consulta nueva ni una columna en la base de
 * datos, y la respuesta es la de la hora a la que se pide la página.
 *
 * En el móvil es una lista de filas —se ven muchas de un vistazo y se sabe
 * cuáles están abiertas—; en cuanto hay sitio, tarjetas con su portada.
 */
export default async function NegociosPage(props: PageProps<"/negocios">) {
  const searchParams = await props.searchParams;

  // El filtro por categoría vivía aquí hasta la Fase 4. Ahora cada categoría
  // tiene su propia pantalla, con sus productos y lo que hay hoy. El enlace
  // antiguo sigue funcionando en lugar de romperse.
  const categoria = first(searchParams.categoria);
  if (categoria) {
    redirect(`/categorias/${encodeURIComponent(categoria)}`);
  }

  const origin = parseCoordinates(
    first(searchParams.lat),
    first(searchParams.lng),
  );
  const soloAbiertos = !origin && first(searchParams.abierto) === "1";

  // Los listados se pintan igual; lo único que cambia es que el de cercanía
  // trae la distancia. Se normalizan aquí para no arrastrar la diferencia
  // hasta el JSX.
  const todos = origin
    ? await getNearbyBusinesses({ origin, radiusM: RADIO_M, limit: 30 })
    : (await getApprovedBusinesses()).map((business) => ({
        ...business,
        distanceM: null,
      }));

  const abiertos = todos.filter((business) => estaAbierto(business.hours));
  const businesses = soloAbiertos ? abiertos : todos;

  return (
    <Pantalla className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
      <SectionTitle
        as="h1"
        titulo="Negocios"
        lead={
          origin
            ? `A menos de ${RADIO_M / 1000} km, del más cercano al más lejano.`
            : soloAbiertos
              ? "Los que puedes visitar en este momento."
              : `Todo lo que hay en ${siteConfig.city.name}.`
        }
      />

      <div className="mt-6 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-5">
        <SearchForm />
        <div className="flex flex-wrap items-center gap-2">
          <Atajo href="/negocios" activo={!origin && !soloAbiertos}>
            Todos
            <Cuenta n={origin ? null : todos.length} />
          </Atajo>
          <Atajo href="/negocios?abierto=1" activo={soloAbiertos}>
            <span aria-hidden className="en-vivo text-abierto" />
            Abiertos
            <Cuenta n={origin ? null : abiertos.length} />
          </Atajo>
          {origin ? (
            <Atajo href="/negocios" activo>
              Cerca de mí · quitar
            </Atajo>
          ) : (
            <NearbyButton variante="chip" />
          )}
        </div>
      </div>

      {businesses.length === 0 ? (
        <div className="mt-8 rounded-[1.75rem] border-2 border-dashed border-border px-6 py-12 text-center">
          <p className="text-pretty text-muted-foreground">
            {origin
              ? "No encontramos negocios cerca de ti. Puede que todavía no hayan puesto su ubicación en el mapa."
              : soloAbiertos
                ? "Ahora mismo no hay ningún negocio abierto. Mira cuándo abren en su perfil."
                : "Todavía no hay negocios publicados."}
          </p>
          {(origin || soloAbiertos) && (
            <SeeAllLink href="/negocios" className="mt-4">
              Ver todos los negocios
            </SeeAllLink>
          )}
        </div>
      ) : (
        <>
          <ul className="mt-6 grid gap-2.5 sm:hidden">
            {businesses.map((business, i) => (
              <li
                key={business.id}
                className="llega min-w-0"
                style={{ "--i": Math.min(i, 12) } as React.CSSProperties}
              >
                <BusinessCard
                  business={business}
                  distanceM={business.distanceM}
                />
              </li>
            ))}
          </ul>
          <ul className="mt-8 hidden gap-5 sm:grid sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((business, i) => (
              <li
                key={business.id}
                className="llega min-w-0"
                style={{ "--i": Math.min(i, 12) } as React.CSSProperties}
              >
                <BusinessCard
                  business={business}
                  distanceM={business.distanceM}
                  variante="tarjeta"
                  className="h-full"
                />
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-10 flex justify-center">
        <SeeAllLink href="/categorias" className="mr-0">
          <LayoutGridIcon className="mr-1.5 size-4" aria-hidden />
          Explorar por categoría
        </SeeAllLink>
      </div>
    </Pantalla>
  );
}
