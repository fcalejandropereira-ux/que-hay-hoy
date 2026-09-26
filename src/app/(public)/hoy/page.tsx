import type { Metadata } from "next";
import Link from "next/link";

import { Chispas } from "@/components/brand/logo";
import { SectionTitle } from "@/components/brand/section-title";
import { siteConfig } from "@/config/site";
import { recordEvent } from "@/features/analytics";
import { PostCard, getLivePosts, limitPerBusiness } from "@/features/posts";
import { cityDayRange, formatLongDay, formatTime } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Solo hoy",
  description: `Lo que se acaba hoy en ${siteConfig.city.name}: promociones y ofertas con las horas contadas.`,
};

/**
 * SOLO HOY.
 *
 * No es "lo que hay publicado", que eso ya es la portada. Es **lo que se
 * acaba**: la urgencia real está en la fecha de fin, no en la de publicación.
 * Una promoción sin caducidad puede ser muy buena, pero no obliga a salir de
 * casa hoy.
 *
 * Tal como se anticipó en el ADR 0004, esto es una consulta sobre `starts_at`
 * y `ends_at`, no una tabla nueva. El día es el de la ciudad, no el del
 * servidor: a las 23:30 en San Miguel ya es el día siguiente en UTC, y "hoy"
 * seguiría siendo hoy.
 *
 * Desde el rediseño abre en una franja de noche: es la única pantalla que se
 * llama como el reloj, y cada tarjeta lleva su cuenta atrás.
 */
export default async function HoyPage() {
  const dia = cityDayRange();

  const [terminanHoy, promociones] = await Promise.all([
    getLivePosts({ endsBefore: dia.end, limit: 24 }),
    getLivePosts({ type: "promotion", limit: 24 }),
  ]);

  const urgentes = limitPerBusiness(terminanHoy, 2).slice(0, 12);

  // Una promoción que ya sale arriba no se repite abajo.
  const yaMostradas = new Set(urgentes.map((post) => post.id));
  const vigentes = limitPerBusiness(
    promociones.filter((post) => !yaMostradas.has(post.id)),
    2,
  ).slice(0, 12);

  // Se mide aparte de la portada a propósito: descubrir y aprovechar son dos
  // intenciones distintas, y mezclarlas daría un número que no dice nada.
  await recordEvent({ type: "today_view" });

  return (
    <div>
      <section className="dark marca-grano bg-background text-foreground">
        <div className="mx-auto w-full max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16 sm:pb-20">
          <p className="sello flex flex-wrap items-center gap-2 text-muted-foreground">
            <Chispas className="marca-latido size-4" />
            {formatLongDay()}
            <span aria-hidden className="text-marca-ambar">
              ·
            </span>
            {formatTime(new Date().toISOString())}
          </p>

          <h1 className="mt-4 text-[clamp(2.9rem,11vw,6rem)] leading-[0.9] font-black tracking-tight text-balance">
            Solo hoy en{" "}
            <span className="text-marca-ambar">{siteConfig.city.name}</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">
            Lo que se acaba esta noche, de lo que menos queda a lo que más. A
            medianoche desaparece.
          </p>

          {urgentes.length > 0 ? (
            <div className="riel riel-rejilla mt-10 [--riel-margen:1rem] sm:[--riel-margen:1.5rem]">
              {urgentes.map((post) => (
                <PostCard key={post.id} post={post} business={post.business} />
              ))}
            </div>
          ) : (
            <div className="mt-10 max-w-xl rounded-3xl border border-dashed border-border p-8">
              <p className="text-lg font-semibold">
                Hoy no hay nada con fecha de caducidad.
              </p>
              <p className="mt-2 text-muted-foreground">
                {vigentes.length > 0
                  ? "Pero hay promociones activas: están justo aquí abajo."
                  : "Mira lo que está vigente en la portada o explora los negocios."}
              </p>
              {vigentes.length === 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link
                    href="/"
                    className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"
                  >
                    Ir a la portada
                  </Link>
                  <Link
                    href="/negocios"
                    className="rounded-full border border-border px-4 py-2 text-sm font-semibold"
                  >
                    Ver negocios
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {vigentes.length > 0 && (
        <section
          id="promociones"
          className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 pt-14 sm:px-6"
        >
          <SectionTitle
            titulo="Promociones activas"
            lead="Siguen en pie más allá de hoy."
          />
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {vigentes.map((post) => (
              <PostCard key={post.id} post={post} business={post.business} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
