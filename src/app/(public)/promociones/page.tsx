import type { Metadata } from "next";
import Link from "next/link";

import { ArrowRightIcon, PercentIcon } from "lucide-react";

import { Chispas } from "@/components/brand/logo";
import { SectionTitle } from "@/components/brand/section-title";
import { siteConfig } from "@/config/site";
import {
  PostCard,
  getLivePosts,
  limitPerBusiness,
  ocurrenciaDeHoy,
} from "@/features/posts";

export const metadata: Metadata = {
  title: "Promociones",
  description: `Las promociones vigentes en ${siteConfig.city.name}: descuentos, 2x1 y ofertas de los negocios de la ciudad.`,
};

/**
 * Todas las promociones vigentes, duren lo que duren.
 *
 * Hasta el ADR 0030 vivían debajo de «Solo hoy», como «Promociones
 * activas». Pero una promoción de un mes no es de hoy, y mezclarla con lo
 * que sí lo es le quitaba el sentido a esa pantalla. Aquí caben todas: las
 * de un día, las de cada semana —que dicen qué días— y las de temporada.
 *
 * Primero las que valen hoy; después, de la más nueva a la más antigua.
 */
export default async function PromocionesPage() {
  const ahora = new Date();
  const vigentes = limitPerBusiness(
    await getLivePosts({ type: "promotion", limit: 60 }),
    3,
  );

  const tocanHoy = vigentes.filter((post) => ocurrenciaDeHoy(post, ahora));
  const resto = vigentes.filter((post) => !tocanHoy.includes(post));
  const promociones = [...tocanHoy, ...resto];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
      <SectionTitle
        as="h1"
        titulo="Promociones"
        lead={`Lo que está en oferta en ${siteConfig.city.name}: las de hoy, las de cada semana y las de temporada.`}
        icono={
          <PercentIcon
            aria-hidden
            className="size-9 shrink-0 text-marca-brasa sm:size-12"
          />
        }
      />

      {promociones.length > 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {promociones.map((post) => (
            <PostCard key={post.id} post={post} business={post.business} />
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-3xl border border-dashed border-border px-6 py-12 text-center text-muted-foreground">
          Ahora mismo no hay promociones. Vuelve pronto: salen aquí en cuanto un
          negocio las publica.
        </p>
      )}

      <Link
        href="/hoy"
        className="mt-10 inline-flex items-center gap-2 font-semibold hover:text-marca-brasa"
      >
        <Chispas className="size-4" />
        Lo que pasa hoy, con su hora, está en Solo hoy
        <ArrowRightIcon className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
