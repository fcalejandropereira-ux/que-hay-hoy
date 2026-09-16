import type { Metadata } from "next";
import Link from "next/link";

import { Chispas } from "@/components/brand/logo";
import { SectionTitle } from "@/components/brand/section-title";
import { siteConfig } from "@/config/site";
import { recordEvent } from "@/features/analytics";
import { PostCard, getLivePosts, limitPerBusiness } from "@/features/posts";
import { cityDayRange, formatLongDay } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Solo hoy",
  description: `Lo que se acaba hoy en ${siteConfig.city.name}: promociones y ofertas con las horas contadas.`,
};

/**
 * SOLO HOY.
 *
 * No es "lo que hay publicado", que eso ya es el Home. Es **lo que se acaba**:
 * la urgencia real está en la fecha de fin, no en la de publicación. Una
 * promoción sin caducidad puede ser muy buena, pero no obliga a salir de casa
 * hoy.
 *
 * Tal como se anticipó en el ADR 0004, esto es una consulta sobre `starts_at`
 * y `ends_at`, no una tabla nueva: la temporalidad estaba en el diseño de
 * `posts` desde la Fase 3.
 *
 * El día es el de la ciudad, no el del servidor. A las 23:30 en San Miguel ya
 * es el día siguiente en UTC, y "hoy" seguiría siendo hoy.
 */
export default async function HoyPage() {
  const dia = cityDayRange();

  const [terminanHoy, promociones] = await Promise.all([
    getLivePosts({ endsBefore: dia.end, limit: 18 }),
    getLivePosts({ type: "promotion", limit: 18 }),
  ]);

  const urgentes = limitPerBusiness(terminanHoy, 2).slice(0, 8);

  // Una promoción que ya sale arriba no se repite abajo.
  const yaMostradas = new Set(urgentes.map((post) => post.id));
  const vigentes = limitPerBusiness(
    promociones.filter((post) => !yaMostradas.has(post.id)),
    2,
  ).slice(0, 8);

  const vacio = urgentes.length === 0 && vigentes.length === 0;

  // Se mide aparte del Home a propósito: descubrir y aprovechar son dos
  // intenciones distintas, y mezclarlas daría un número que no dice nada.
  await recordEvent({ type: "today_view" });

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      {/* La única pantalla que se llama como el reloj. Encabezarla con la
          fecha de la ciudad no es adorno: es la prueba de que lo de abajo
          caduca de verdad. */}
      <p className="flex items-center gap-2 font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
        <Chispas className="marca-latido size-4" />
        {formatLongDay()}
      </p>

      <h1 className="mt-3 text-4xl font-black text-balance sm:text-5xl">
        Solo hoy en{" "}
        <span className="text-marca-brasa">{siteConfig.city.name}</span>
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Lo que se acaba esta noche.
      </p>

      {vacio && (
        <div className="mt-10 rounded-xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
          <Chispas className="mx-auto size-7 opacity-40" />
          <p className="mt-4">Hoy no hay nada con fecha de caducidad.</p>
          <p className="mt-2">
            <Link href="/" className="underline">
              Mira lo que hay publicado
            </Link>{" "}
            o{" "}
            <Link href="/negocios" className="underline">
              explora los negocios
            </Link>
            .
          </p>
        </div>
      )}

      {urgentes.length > 0 && (
        <section className="mt-12">
          <SectionTitle
            titulo="Termina hoy"
            lead="De lo que menos queda, primero."
          />

          <div className="mt-6 grid gap-4">
            {urgentes.map((post) => (
              <PostCard key={post.id} post={post} business={post.business} />
            ))}
          </div>
        </section>
      )}

      {vigentes.length > 0 && (
        <section className="mt-14">
          <SectionTitle
            titulo="Promociones activas"
            lead="Siguen en pie más allá de hoy."
          />

          <div className="mt-6 grid gap-4">
            {vigentes.map((post) => (
              <PostCard key={post.id} post={post} business={post.business} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
