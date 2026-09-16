import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { SectionTitle } from "@/components/brand/section-title";
import { siteConfig } from "@/config/site";
import {
  BusinessCard,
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

  // Los dos listados se pintan igual; lo único que cambia es que el de
  // cercanía trae la distancia. Se normalizan aquí para no arrastrar la
  // diferencia hasta el JSX.
  const businesses = origin
    ? await getNearbyBusinesses({ origin, radiusM: RADIO_M, limit: 30 })
    : (await getApprovedBusinesses()).map((business) => ({
        ...business,
        distanceM: null,
      }));

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <SectionTitle
        as="h1"
        titulo="Negocios"
        lead={
          origin
            ? `Lo que tienes a menos de ${RADIO_M / 1000} km.`
            : `Lo que hay en ${siteConfig.city.name}.`
        }
      />

      <div className="mt-6">
        <SearchForm />
      </div>

      <div className="mt-4">
        {origin ? (
          <Link
            href="/negocios"
            className="text-sm text-muted-foreground hover:underline"
          >
            ← Ver todos los negocios
          </Link>
        ) : (
          <NearbyButton />
        )}
      </div>

      <div className="mt-8 grid gap-3">
        {businesses.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {origin
              ? "No encontramos negocios cerca de ti. Puede que todavía no hayan puesto su ubicación en el mapa."
              : "Todavía no hay negocios publicados."}
          </p>
        ) : (
          businesses.map((business) => (
            <BusinessCard
              key={business.id}
              business={business}
              distanceM={business.distanceM}
            />
          ))
        )}
      </div>

      <div className="mt-10">
        <Link href="/categorias" className="text-sm underline">
          Explorar por categoría
        </Link>
      </div>
    </div>
  );
}
