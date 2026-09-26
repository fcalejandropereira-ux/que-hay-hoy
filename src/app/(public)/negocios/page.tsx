import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { cn } from "cn";

import { SectionTitle } from "@/components/brand/section-title";
import { SeeAllLink } from "@/components/brand/see-all-link";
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
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <SectionTitle
        as="h1"
        titulo="Negocios"
        lead={
          origin
            ? `Lo que tienes a menos de ${RADIO_M / 1000} km, del más cercano al más lejano.`
            : soloAbiertos
              ? "Los que puedes visitar en este momento."
              : `Todo lo que hay en ${siteConfig.city.name}.`
        }
      />

      <div className="mt-7 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <SearchForm />
        <div className="flex flex-wrap items-center gap-2">
          <Filtro href="/negocios" activo={!origin && !soloAbiertos}>
            Todos
            <Cuenta n={origin ? null : todos.length} />
          </Filtro>
          <Filtro href="/negocios?abierto=1" activo={soloAbiertos}>
            <span className="size-2 rounded-full bg-abierto" aria-hidden />
            Abiertos ahora
            <Cuenta n={origin ? null : abiertos.length} />
          </Filtro>
          {origin ? (
            <Filtro href="/negocios" activo>
              Cerca de mí · quitar
            </Filtro>
          ) : (
            <NearbyButton variante="chip" />
          )}
        </div>
      </div>

      {businesses.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-border px-6 py-12 text-center">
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
          {/* Filas en el móvil —se ven muchas de un vistazo—, tarjetas con
              portada en cuanto hay sitio. */}
          <div className="mt-8 grid gap-3 sm:hidden">
            {businesses.map((business) => (
              <BusinessCard
                key={business.id}
                business={business}
                distanceM={business.distanceM}
              />
            ))}
          </div>
          <div className="mt-10 hidden gap-5 sm:grid sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((business) => (
              <BusinessCard
                key={business.id}
                business={business}
                distanceM={business.distanceM}
                variante="tarjeta"
              />
            ))}
          </div>
        </>
      )}

      <div className="mt-12 flex justify-center">
        <SeeAllLink href="/categorias">Explorar por categoría</SeeAllLink>
      </div>
    </div>
  );
}

function Filtro({
  href,
  activo,
  children,
}: {
  href: string;
  activo: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={activo ? "page" : undefined}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors",
        activo
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-card hover:border-marca-ambar hover:bg-accent",
      )}
    >
      {children}
    </Link>
  );
}

function Cuenta({ n }: { n: number | null }) {
  if (n === null) return null;
  return (
    <span className="rounded-full bg-secondary px-1.5 py-0.5 text-xs text-foreground tabular-nums">
      {n}
    </span>
  );
}
