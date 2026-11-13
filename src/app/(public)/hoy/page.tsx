import type { Metadata } from "next";
import Link from "next/link";

import { ArrowRightIcon } from "lucide-react";
import { cn } from "cn";

import { HojaDelDia } from "@/components/brand/hoja-del-dia";
import { Chispas } from "@/components/brand/logo";
import { Reloj } from "@/components/brand/reloj";
import { Pantalla } from "@/components/layout/pantalla";
import { ShareButton } from "@/components/share/share-button";
import { siteConfig } from "@/config/site";
import { recordEvent } from "@/features/analytics";
import {
  Boleto,
  RefrescarAlVolver,
  compararMomentos,
  getAgenda,
  hojaParaCompartir,
  limitPerBusiness,
  momentoDe,
  type EnAgenda,
} from "@/features/posts";
import { addDays, cityDate, formatWeekdayDay } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Solo hoy",
  description: `Lo que pasa hoy en ${siteConfig.city.name}: eventos con su hora, ofertas de un día y las promociones que tocan hoy.`,
};

/**
 * SOLO HOY, el alma del producto: la agenda del día.
 *
 * Es **lo que ocurre hoy** (ADR 0030): el evento de esta noche, la oferta de
 * un solo día, la promoción de cada martes cuando es martes. No lo que
 * termina hoy —una promoción de un mes no es de hoy aunque sea su último
 * día— ni todo lo vigente, que eso es la portada.
 *
 * Desde el rediseño (ADR 0037) se lee como la agenda de un teléfono: arriba,
 * lo que **ya está en marcha**; después, **la línea de ahora**, con la hora
 * de San Miguel; y debajo, lo que viene, de lo más próximo a lo más tarde.
 * Lo que empieza en menos de una hora queda justo debajo de la línea, con
 * el talón del boleto encendido: todavía da tiempo a llegar. Cada boleto
 * lleva su aviso en vivo, así que lo que a las cinco dice «Hoy a las 6:00» a
 * las cinco en punto dice «Empieza en 1 hora».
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
  const enMarcha = agenda
    .filter(
      (post) =>
        post.momento.estado === "ahora" ||
        post.momento.estado === "todo-el-dia",
    )
    .sort(porInicio);
  const proximo = agenda
    .filter(
      (post) =>
        post.momento.estado === "pronto" || post.momento.estado === "mas-tarde",
    )
    .sort(porInicio);
  const pronto = proximo.filter((post) => post.momento.estado === "pronto");

  const deManana = limitPerBusiness(manana, 2).slice(0, 9);
  const diaDeManana = formatWeekdayDay(addDays(cityDate(ahora), 1));

  // Se mide aparte de la portada a propósito: descubrir y aprovechar son dos
  // intenciones distintas, y mezclarlas daría un número que no dice nada.
  await recordEvent({ type: "today_view" });

  return (
    <Pantalla>
      <RefrescarAlVolver />

      {/* --- Cabecera de noche ------------------------------------------- */}
      <section
        data-noche-arriba
        className="dark marca-grano bg-background text-foreground"
      >
        <div className="mx-auto grid w-full max-w-6xl grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-x-5 gap-y-5 px-4 pt-5 pb-8 sm:grid-cols-[10rem_minmax(0,1fr)] sm:px-6 sm:pt-10 sm:pb-12 md:gap-x-10">
          <HojaDelDia ahora={ahora} mini className="-rotate-3" />

          <div className="min-w-0">
            <h1
              data-titulo="Solo hoy"
              className="text-[2.9rem] leading-[0.85] font-black tracking-[-0.045em] sm:text-7xl"
            >
              Solo hoy{" "}
              <Chispas className="marca-latido inline-block size-8 -translate-y-4 align-baseline sm:size-12 sm:-translate-y-6" />
            </h1>
            <p className="mt-2 text-[0.95rem] leading-snug text-muted-foreground sm:mt-4 sm:text-lg">
              Lo que pasa hoy en {siteConfig.city.name}.{" "}
              <span className="text-foreground">Mañana, otra cosa.</span>
            </p>
          </div>

          {agenda.length > 0 && (
            <ul className="col-span-2 flex flex-wrap gap-2 text-sm font-extrabold">
              {enMarcha.length > 0 && (
                <Contador color="text-abierto" n={enMarcha.length}>
                  en marcha
                </Contador>
              )}
              {pronto.length > 0 && (
                <Contador color="text-marca-brasa" n={pronto.length}>
                  {pronto.length === 1 ? "empieza pronto" : "empiezan pronto"}
                </Contador>
              )}
              {proximo.length - pronto.length > 0 && (
                <Contador n={proximo.length - pronto.length}>
                  más tarde
                </Contador>
              )}
            </ul>
          )}
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 pt-7 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14 lg:pt-12">
        {/* --- La agenda --------------------------------------------------- */}
        <div className="min-w-0">
          {agenda.length > 0 ? (
            <div className="grid gap-3">
              {enMarcha.length > 0 && (
                <section className="grid gap-3">
                  <Grupo titulo="En marcha" punto="text-abierto" vivo />
                  <ol className="grid gap-3">
                    {enMarcha.map((post, i) => (
                      <Fila key={post.id} post={post} ahora={ahora} i={i} />
                    ))}
                  </ol>
                </section>
              )}

              <LineaDeAhora ahora={ahora} />

              <section className="grid gap-3">
                <h2 className="sr-only">Lo que viene hoy</h2>
                {proximo.length > 0 ? (
                  <ol className="grid gap-3">
                    {proximo.map((post, i) => (
                      <Fila
                        key={post.id}
                        post={post}
                        ahora={ahora}
                        i={enMarcha.length + i}
                      />
                    ))}
                  </ol>
                ) : (
                  <p className="rounded-[1.35rem] border-2 border-dashed border-border px-5 py-6 text-center text-muted-foreground">
                    No hay nada más anunciado para hoy.
                    {deManana.length > 0 && " Mira lo de mañana."}
                  </p>
                )}
              </section>

              <PasarLaHoja
                texto={hojaParaCompartir([...enMarcha, ...proximo], ahora)}
              />
            </div>
          ) : (
            <Vacio hayManana={deManana.length > 0} />
          )}
        </div>

        {/* --- Mañana ------------------------------------------------------ */}
        <aside className="grid content-start gap-6 lg:sticky lg:top-24">
          {deManana.length > 0 && (
            <section id="manana" className="scroll-mt-24">
              <h2 className="text-[1.6rem] leading-none font-black">Mañana</h2>
              <p className="mt-1.5 text-[0.95rem] text-muted-foreground">
                {diaDeManana.charAt(0).toUpperCase()}
                {diaDeManana.slice(1)}. Ya está anunciado; mañana sale arriba,
                con su aviso.
              </p>
              <ul className="mt-4 grid gap-3">
                {deManana.map((post) => (
                  <li key={post.id}>
                    <Boleto
                      post={post}
                      ocurrencia={post.ocurrencia}
                      ahora={ahora}
                      manana
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <ParaNegocios />
        </aside>
      </div>
    </Pantalla>
  );
}

/** Lo que empieza antes, primero; lo de todo el día, al principio. */
function porInicio(a: EnAgenda, b: EnAgenda): number {
  if (a.ocurrencia.todoElDia !== b.ocurrencia.todoElDia) {
    return a.ocurrencia.todoElDia ? -1 : 1;
  }
  return Date.parse(a.ocurrencia.inicio) - Date.parse(b.ocurrencia.inicio);
}

function Fila({ post, ahora, i }: { post: EnAgenda; ahora: Date; i: number }) {
  return (
    <li className="llega" style={{ "--i": i } as React.CSSProperties}>
      <Boleto post={post} ocurrencia={post.ocurrencia} ahora={ahora} />
    </li>
  );
}

function Grupo({
  titulo,
  punto,
  vivo = false,
}: {
  titulo: string;
  punto: string;
  vivo?: boolean;
}) {
  return (
    <h2 className="flex items-center gap-2 pt-1 text-[1.15rem] font-black">
      <span
        aria-hidden
        className={cn(
          vivo ? "en-vivo" : "size-2 rounded-full bg-current",
          punto,
        )}
      />
      {titulo}
    </h2>
  );
}

/**
 * La línea de ahora: la del calendario del teléfono, que dice en qué punto
 * del día estamos. Lo de arriba ya empezó; lo de abajo, todavía no.
 */
function LineaDeAhora({ ahora }: { ahora: Date }) {
  return (
    <div className="relative my-2 flex items-center gap-3">
      <p className="flex shrink-0 items-center gap-2 rounded-full bg-marca-chispa px-3 py-1.5 text-sm font-black text-marca-papel shadow-tarjeta">
        <span aria-hidden className="en-vivo text-marca-papel" />
        Ahora · <Reloj inicial={ahora.toISOString()} />
      </p>
      <span
        aria-hidden
        className="h-[2px] flex-1 rounded-full bg-marca-chispa"
      />
    </div>
  );
}

/**
 * Al final de la agenda, cuando ya se ha leído: pasársela a alguien. El
 * mensaje lleva lo de hoy línea a línea, con su hora (`hojaParaCompartir`),
 * porque un plan se decide en el chat, no abriendo un enlace.
 */
function PasarLaHoja({ texto }: { texto: string }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-[1.35rem] bg-secondary/70 py-3 pr-3 pl-5">
      <p className="min-w-0 text-[0.95rem] leading-snug">
        <span className="font-extrabold">¿Con quién vas?</span>{" "}
        <span className="text-muted-foreground">Pásale la hoja de hoy.</span>
      </p>
      <ShareButton
        path="/hoy"
        titulo={`Solo hoy en ${siteConfig.city.name}`}
        texto={texto}
        etiqueta="Compartir la agenda"
        avisoCopiado="Agenda copiada"
        variant="tinta"
        className="shrink-0"
      />
    </div>
  );
}

function Contador({
  n,
  color,
  children,
}: {
  n: number;
  color?: string;
  children: React.ReactNode;
}) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-[0.85rem] text-card-foreground ring-1 ring-border ring-inset">
      <span
        className={cn(
          "font-display text-base leading-none font-black tabular-nums",
          color,
        )}
      >
        {n}
      </span>
      <span className="font-bold text-muted-foreground">{children}</span>
    </li>
  );
}

function Vacio({ hayManana }: { hayManana: boolean }) {
  return (
    <div className="rounded-[1.75rem] border-2 border-dashed border-border px-6 py-10 text-center">
      <Chispas className="mx-auto size-9" />
      <p className="mt-4 font-display text-2xl leading-tight font-black">
        Hoy todavía no hay nada anunciado.
      </p>
      <p className="mx-auto mt-2 max-w-sm text-muted-foreground">
        {hayManana
          ? "Pero mañana sí: míralo aquí al lado."
          : "Mira lo que está vigente en Inicio o explora los negocios."}
      </p>
      {!hayManana && (
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link
            href="/"
            className="pulsable inline-flex h-11 items-center rounded-full bg-foreground px-5 font-extrabold text-background"
          >
            Ir a Inicio
          </Link>
          <Link
            href="/negocios"
            className="pulsable inline-flex h-11 items-center rounded-full bg-card px-5 font-extrabold ring-1 ring-border ring-inset"
          >
            Ver negocios
          </Link>
        </div>
      )}
    </div>
  );
}

/**
 * La otra mitad de «Solo hoy»: sin negocios que publiquen lo de hoy, esta
 * pantalla está vacía. Se lo dice a quien tiene uno, con lo que puede hacer.
 */
function ParaNegocios() {
  return (
    <section className="rounded-[1.6rem] bg-primary p-5 text-primary-foreground">
      <p className="font-display text-xl leading-tight font-black">
        ¿Tienes un negocio en {siteConfig.city.name}?
      </p>
      <p className="mt-1.5 text-[0.95rem] text-pretty opacity-80">
        Sal aquí: un evento con su hora, una oferta de un día o tu promoción de
        cada semana, que sale sola el día que toca.
      </p>
      <Link
        href="/mi-negocio"
        className="pulsable mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-marca-tinta px-5 text-sm font-extrabold text-marca-papel"
      >
        Publicar en Solo hoy
        <ArrowRightIcon className="size-4" aria-hidden />
      </Link>
    </section>
  );
}
