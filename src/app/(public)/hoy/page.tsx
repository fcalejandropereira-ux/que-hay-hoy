import type { Metadata } from "next";
import Link from "next/link";

import { siteConfig } from "@/config/site";
import { recordEvent } from "@/features/analytics";
import { PostCard, getLivePosts, limitPerBusiness } from "@/features/posts";
import { cityDayRange, formatTime } from "@/lib/datetime";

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
      <h1 className="text-3xl font-semibold tracking-tight">
        Solo hoy en {siteConfig.city.name}
      </h1>
      <p className="mt-1 text-muted-foreground">
        Hasta las {formatTime(dia.end)} de hoy.
      </p>

      {vacio && (
        <div className="mt-8 rounded-xl border border-dashed border-border/60 p-8 text-center text-sm text-muted-foreground">
          <p>Hoy no hay nada con fecha de caducidad.</p>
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
        <section className="mt-8">
          <h2 className="text-xl font-semibold tracking-tight">Termina hoy</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            De lo que menos queda, primero.
          </p>

          <div className="mt-5 grid gap-4">
            {urgentes.map((post) => (
              <PostCard key={post.id} post={post} business={post.business} />
            ))}
          </div>
        </section>
      )}

      {vigentes.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-semibold tracking-tight">
            Promociones activas
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Siguen en pie más allá de hoy.
          </p>

          <div className="mt-5 grid gap-4">
            {vigentes.map((post) => (
              <PostCard key={post.id} post={post} business={post.business} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
