import type { Metadata } from "next";
import Link from "next/link";

import { ArrowRightIcon, ClockIcon, StoreIcon } from "lucide-react";

import { Chispas } from "@/components/brand/logo";
import { SectionTitle } from "@/components/brand/section-title";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { recordEvent } from "@/features/analytics";
import {
  PostCard,
  RefrescarAlVolver,
  compararMomentos,
  getAgenda,
  limitPerBusiness,
  momentoDe,
} from "@/features/posts";
import {
  addDays,
  cityDate,
  formatLongDay,
  formatTime,
  formatWeekdayDay,
} from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Solo hoy",
  description: `Lo que pasa hoy en ${siteConfig.city.name}: eventos con su hora, ofertas de un día y las promociones que tocan hoy.`,
};

/**
 * SOLO HOY, el alma del producto.
 *
 * Es **lo que ocurre hoy** (ADR 0030): el evento de esta noche, la oferta de
 * un solo día, la promoción de cada martes cuando es martes. No lo que
 * termina hoy —una promoción de un mes no es de hoy aunque sea su último
 * día— ni todo lo vigente, que eso es la portada.
 *
 * Se lee como la agenda del día, en el orden en que importa a quien la mira
 * con el teléfono en la calle: lo que **empieza pronto** (y todavía da tiempo
 * a llegar), lo que está pasando **ahora mismo**, y lo que viene **más
 * tarde**. Cada tarjeta lleva su aviso en vivo, así que lo que a las cinco
 * dice «Hoy a las 6:00» a las cinco en punto dice «Empieza en 1 hora».
 *
 * Debajo, lo que ya está anunciado para **mañana**: es la razón para volver.
 *
 * El día es el de la ciudad, no el del servidor: a las 23:30 en San Miguel
 * ya es el día siguiente en UTC, y «hoy» sigue siendo hoy.
 */
export default async function HoyPage() {
  const ahora = new Date();
  const { hoy, manana } = await getAgenda(ahora);

  const ordenados = hoy
    .map((post) => ({ ...post, momento: momentoDe(post.ocurrencia, ahora) }))
    .sort(compararMomentos);

  // El tope por negocio, sobre la lista ya ordenada: si un negocio tiene más
  // de tres cosas hoy, se queda con las más urgentes y deja sitio al resto.
  const agenda = limitPerBusiness(ordenados, 3).slice(0, 30);
  const pronto = agenda.filter((post) => post.momento.estado === "pronto");
  const enMarcha = agenda.filter(
    (post) =>
      post.momento.estado === "ahora" || post.momento.estado === "todo-el-dia",
  );
  const masTarde = agenda.filter((post) => post.momento.estado === "mas-tarde");

  const deManana = limitPerBusiness(manana, 2).slice(0, 9);
  const diaDeManana = formatWeekdayDay(addDays(cityDate(ahora), 1));

  // Se mide aparte de la portada a propósito: descubrir y aprovechar son dos
  // intenciones distintas, y mezclarlas daría un número que no dice nada.
  await recordEvent({ type: "today_view" });

  return (
    <div>
      <RefrescarAlVolver />

      <section className="dark marca-grano bg-background text-foreground">
        <div className="mx-auto w-full max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16 sm:pb-20">
          <p className="sello flex flex-wrap items-center gap-2 text-muted-foreground">
            <Chispas className="marca-latido size-4" />
            {formatLongDay()}
            <span aria-hidden className="text-marca-ambar">
              ·
            </span>
            {formatTime(ahora.toISOString())}
          </p>

          <h1 className="mt-4 text-[clamp(2.9rem,11vw,6rem)] leading-[0.9] font-black tracking-tight text-balance">
            Solo hoy en{" "}
            <span className="text-marca-ambar">{siteConfig.city.name}</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">
            Lo que pasa hoy en la ciudad: eventos, ofertas de un día y las
            promociones que tocan hoy. Mañana, otra cosa.
          </p>

          {agenda.length > 0 ? (
            <div className="mt-12 grid gap-14">
              {pronto.length > 0 && (
                <Bloque
                  titulo="Empieza pronto"
                  lead="En menos de una hora. Todavía llegas."
                  icono={<Chispas className="marca-latido size-7 sm:size-8" />}
                >
                  {pronto.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      business={post.business}
                    />
                  ))}
                </Bloque>
              )}

              {enMarcha.length > 0 && (
                <Bloque
                  titulo="Ahora mismo"
                  lead="Está pasando o vale todo el día: puedes ir ya."
                  icono={
                    <span
                      aria-hidden
                      className="mx-1 size-3.5 shrink-0 rounded-full bg-abierto"
                    />
                  }
                >
                  {enMarcha.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      business={post.business}
                    />
                  ))}
                </Bloque>
              )}

              {masTarde.length > 0 && (
                <Bloque
                  titulo="Más tarde"
                  lead="Lo que viene hoy, por orden de hora."
                  icono={
                    <ClockIcon
                      aria-hidden
                      className="size-7 shrink-0 text-muted-foreground sm:size-8"
                    />
                  }
                >
                  {masTarde.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      business={post.business}
                    />
                  ))}
                </Bloque>
              )}
            </div>
          ) : (
            <div className="mt-10 max-w-xl rounded-3xl border border-dashed border-border p-8">
              <p className="text-lg font-semibold">
                Hoy todavía no hay nada anunciado.
              </p>
              <p className="mt-2 text-muted-foreground">
                {deManana.length > 0
                  ? "Pero mañana sí: míralo justo aquí abajo."
                  : "Mira lo que está vigente en la portada o explora los negocios."}
              </p>
              {deManana.length === 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  <Button asChild>
                    <Link href="/">Ir a la portada</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/negocios">Ver negocios</Link>
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {deManana.length > 0 && (
        <section
          id="manana"
          className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 pt-14 sm:px-6"
        >
          <SectionTitle
            titulo="Mañana"
            lead={`${diaDeManana.charAt(0).toUpperCase()}${diaDeManana.slice(1)}. Ya está anunciado; mañana saldrá arriba, con su aviso.`}
          />
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {deManana.map((post) => (
              <PostCard key={post.id} post={post} business={post.business} />
            ))}
          </div>
        </section>
      )}

      <ParaNegocios />
    </div>
  );
}

/** Un momento del día: su encabezado y sus tarjetas. */
function Bloque({
  titulo,
  lead,
  icono,
  children,
}: {
  titulo: string;
  lead: string;
  icono: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section>
      <SectionTitle titulo={titulo} lead={lead} icono={icono} />
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {children}
      </div>
    </section>
  );
}

/**
 * La otra mitad de «Solo hoy»: sin negocios que publiquen lo de hoy, esta
 * pantalla está vacía. Se lo dice a quien tiene uno, con lo que puede hacer.
 */
function ParaNegocios() {
  return (
    <section className="mx-auto mt-16 w-full max-w-6xl px-4 sm:px-6">
      <div className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-marca-brasa">
            <StoreIcon className="size-5" aria-hidden />
          </span>
          <div>
            <p className="font-display text-xl font-extrabold">
              ¿Tienes un negocio en {siteConfig.city.name}?
            </p>
            <p className="mt-1 max-w-xl text-pretty text-muted-foreground">
              Sal aquí: publica un evento con su hora, una oferta de un día o tu
              promoción de cada semana, que sale sola el día que toca.
            </p>
          </div>
        </div>
        <Button asChild size="lg" className="shrink-0">
          <Link href="/mi-negocio">
            Publicar en Solo hoy
            <ArrowRightIcon aria-hidden />
          </Link>
        </Button>
      </div>
    </section>
  );
}
