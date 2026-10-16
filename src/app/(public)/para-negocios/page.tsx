import type { Metadata } from "next";
import Link from "next/link";

import {
  ArrowRightIcon,
  CalendarClockIcon,
  ChartColumnIcon,
  CheckIcon,
  MessageCircleIcon,
  PlusIcon,
  QrCodeIcon,
  SearchIcon,
  StoreIcon,
} from "lucide-react";
import { cn } from "cn";

import { Chispas } from "@/components/brand/logo";
import { SectionTitle } from "@/components/brand/section-title";
import { Pantalla } from "@/components/layout/pantalla";
import { siteConfig } from "@/config/site";
import {
  PRO_BENEFITS,
  PRO_MONTHLY_PRICE,
  formatUsd,
  getFreePlanLimits,
  type FreePlanLimits,
} from "@/features/plans";
import { Boleto, TarjetaMomento } from "@/features/posts";

export const metadata: Metadata = {
  title: "Para negocios: planes y precios",
  description: `Publica tus promociones y lo que pasa hoy en tu negocio de ${siteConfig.city.name}. Gratis para empezar; Pro por ${formatUsd(PRO_MONTHLY_PRICE)} al mes.`,
};

/**
 * La página para el dueño de un negocio que todavía no se ha registrado.
 *
 * Contesta, antes de pedirle el correo, las tres preguntas con las que llega:
 * qué gana, cuánto cuesta y qué pasa si deja de pagar. Hasta ahora los
 * planes solo se veían dentro del panel, después de registrarse.
 *
 * Los límites del plan Gratis vienen de la base de datos (ADR 0033) y el
 * precio de `PRO_MONTHLY_PRICE`, igual que en los correos y en los términos.
 * Lo que se promete aquí —devolución en 8 días, no se renueva solo, bajar de
 * plan no oculta nada— es lo que dicen los términos (`/terminos#negocios`).
 */
export default async function ParaNegociosPage() {
  const limites = await getFreePlanLimits();
  const precio = formatUsd(PRO_MONTHLY_PRICE);
  const whatsapp = siteConfig.contact.whatsapp;
  const hablar = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(
        `Hola, tengo un negocio en ${siteConfig.city.name} y quiero saber más de ${siteConfig.shortName}.`,
      )}`
    : null;
  const pedirPro = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(
        "Hola, quiero el plan Pro para mi negocio.",
      )}`
    : null;

  return (
    <Pantalla>
      {/* --- Portada ------------------------------------------------------ */}
      <section className="marca-grano relative overflow-x-clip">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 pt-6 pb-12 sm:px-6 sm:pt-14 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:items-center md:pb-20">
          <div>
            <p className="sello flex items-center gap-2 text-muted-foreground">
              <StoreIcon className="size-4 text-marca-brasa" aria-hidden />
              Para negocios de {siteConfig.city.name}
            </p>
            <h1
              data-titulo="Para negocios"
              className="mt-3 text-[clamp(2.6rem,10vw,4.75rem)] leading-[0.9] font-black tracking-[-0.04em]"
            >
              Que la ciudad sepa lo que tienes hoy.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">
              Publica tus promociones, tus productos y lo que pasa hoy en tu
              negocio. La gente de {siteConfig.city.name} lo ve y te escribe por
              WhatsApp. Empezar es gratis.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link
                href="/mi-negocio/nuevo"
                className="pulsable inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-extrabold text-primary-foreground"
              >
                Registrar mi negocio gratis
                <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
              {hablar && (
                <a
                  href={hablar}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pulsable inline-flex h-12 items-center gap-2 rounded-full bg-card px-5 font-extrabold ring-1 ring-border ring-inset"
                >
                  <MessageCircleIcon className="size-4" aria-hidden />
                  Hablar por WhatsApp
                </a>
              )}
            </div>
            {/* La única puerta de entrada para quien ya tiene cuenta: la
                cabecera no lleva «Entrar», que al visitante le hacía creer
                que la necesitaba (ADR 0038). Sin sesión, el panel pide
                entrar y vuelve a él. */}
            <p className="mt-5 text-sm text-muted-foreground">
              ¿Tu negocio ya está aquí?{" "}
              <Link
                href="/mi-negocio"
                className="font-extrabold text-foreground underline decoration-2 underline-offset-4 hover:text-brasa-texto"
              >
                Entra a tu panel
              </Link>
            </p>
          </div>

          <Muestras />
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-6xl gap-16 px-4 sm:px-6 md:gap-24">
        {/* --- Lo que consigues ------------------------------------------- */}
        <section className="grid gap-7">
          <SectionTitle
            titulo="Lo que consigues"
            lead="Todo esto viene con el plan Gratis."
          />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
            <Ventaja icono={CalendarClockIcon} titulo="Salir en «Solo hoy»">
              El menú del día, un evento o una oferta de un día salen en la
              agenda de la ciudad con su hora y su cuenta atrás. Lo que se
              repite cada semana sale solo, sin volver a publicarlo.
            </Ventaja>
            <Ventaja icono={MessageCircleIcon} titulo="Clientes por WhatsApp">
              Un toque y te escriben. El mensaje ya dice que te encontraron aquí
              y qué promoción vieron, así sabes de dónde viene cada cliente.
            </Ventaja>
            <Ventaja icono={SearchIcon} titulo="Que te encuentren">
              En el buscador, en tu categoría, en «Abierto ahora» con tus
              horarios y en «Cerca de mí» con tu ubicación.
            </Ventaja>
            <Ventaja icono={ChartColumnIcon} titulo="Saber si funciona">
              Cuántas personas vieron tu perfil y cuántas te contactaron.
              Personas de verdad: los buscadores y robots no cuentan.
            </Ventaja>
            <Ventaja icono={QrCodeIcon} titulo="Cartel con código QR">
              Listo para imprimir y poner en el mostrador: quien lo escanea
              llega a tu perfil, con lo que tienes hoy.
            </Ventaja>
            <Ventaja icono={StoreIcon} titulo="Tu página, sin pagar una web">
              Fotos, catálogo con precios, horarios, dirección y redes, con un
              enlace propio para compartir.
            </Ventaja>
          </ul>
        </section>

        {/* --- Planes ------------------------------------------------------ */}
        <section id="planes" className="grid scroll-mt-24 gap-7">
          <SectionTitle
            titulo="Planes y precios"
            lead="Empieza gratis. Pasa a Pro cuando lo necesites, y vuelve cuando quieras."
          />
          <div className="grid gap-4 md:grid-cols-2">
            <Plan
              nombre="Gratis"
              precio="$0"
              detalle="Para siempre"
              incluye={incluyeGratis(limites)}
            >
              <Link
                href="/mi-negocio/nuevo"
                className="pulsable inline-flex h-12 w-full items-center justify-center rounded-full bg-card font-extrabold ring-1 ring-border ring-inset"
              >
                Registrar mi negocio
              </Link>
            </Plan>
            <Plan
              nombre="Pro"
              precio={precio}
              detalle="al mes, IVA incluido"
              incluye={[
                "Todo lo de Gratis, y además:",
                ...PRO_BENEFITS.map((linea) => linea.replace(/\.$/, "")),
              ]}
              destacado
            >
              {pedirPro && (
                <a
                  href={pedirPro}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pulsable inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary font-extrabold text-primary-foreground"
                >
                  <MessageCircleIcon className="size-4" aria-hidden />
                  Pedir Pro por WhatsApp
                </a>
              )}
              <p className="text-center text-sm text-pretty text-muted-foreground">
                Por transferencia o en efectivo. No se renueva solo. La primera
                vez, si en 8 días no te sirve, te devolvemos el dinero.
              </p>
            </Plan>
          </div>
        </section>

        {/* --- Cómo empezar ------------------------------------------------ */}
        <section className="grid gap-7">
          <SectionTitle titulo="Cómo empezar" />
          <ol className="relative grid gap-6 md:grid-cols-3 md:gap-5">
            <Paso n={1} titulo="Crea tu cuenta">
              Con tu nombre y tu correo, o con Google. Te llega un correo para
              confirmarla.
            </Paso>
            <Paso n={2} titulo="Registra tu negocio">
              Nombre, categoría y dirección. Lo revisamos antes de publicarlo y,
              mientras tanto, puedes completar fotos, horarios y catálogo.
            </Paso>
            <Paso n={3} titulo="Publica lo de hoy" ultimo>
              Una promoción, el menú del día o un evento. Desde el teléfono, en
              un par de minutos.
            </Paso>
          </ol>
        </section>

        {/* --- Preguntas --------------------------------------------------- */}
        <section className="grid gap-7">
          <SectionTitle titulo="Preguntas frecuentes" />
          <div className="grid gap-2.5">
            <Pregunta titulo="¿Cuánto cuesta?">
              Crear el perfil y publicar es gratis. El plan Pro cuesta {precio}{" "}
              al mes, con el IVA incluido.
            </Pregunta>
            <Pregunta titulo="¿Cómo se paga Pro?">
              Nos escribes por WhatsApp y pagas por transferencia o en efectivo.
              En cuanto recibimos el pago, Pro queda activo.
            </Pregunta>
            <Pregunta titulo="¿Se renueva solo?">
              No. Te avisamos por correo siete días antes de que termine y el
              mismo día. Si no renuevas, vuelves a Gratis.
            </Pregunta>
            <Pregunta titulo="¿Qué pasa si dejo de pagar?">
              Nada de lo que publicaste se borra ni se oculta. Solo no podrás
              añadir más mientras estés por encima de los límites de Gratis.
            </Pregunta>
            <Pregunta titulo="¿Puedo probar Pro?">
              Sí. La primera vez que lo contratas, si en los 8 días siguientes
              decides que no te sirve, te devolvemos el dinero completo.
            </Pregunta>
            <Pregunta titulo="¿Por qué revisan mi negocio antes de publicarlo?">
              Para que todo lo que se ve aquí sea de negocios reales de{" "}
              {siteConfig.city.name}. Mientras lo revisamos puedes ir
              completando tu perfil.
            </Pregunta>
            <Pregunta titulo="¿Quién ve mis estadísticas?">
              Solo tú y tu equipo. Y tú tampoco ves quién te visitó: solo
              cuántas personas.
            </Pregunta>
          </div>
          <p className="text-sm text-muted-foreground">
            Todos los detalles están en las{" "}
            <Link
              href="/terminos#negocios"
              className="font-bold text-foreground underline underline-offset-2"
            >
              condiciones para negocios
            </Link>
            .
          </p>
        </section>

        {/* --- Cierre ------------------------------------------------------ */}
        <section className="dark marca-grano overflow-hidden rounded-[2rem] bg-background p-8 text-center text-foreground sm:p-14">
          <Chispas className="mx-auto size-10" />
          <h2 className="mt-4 text-[2rem] leading-[0.95] font-black sm:text-5xl">
            Tu negocio, en la hoja de hoy de {siteConfig.city.name}.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-pretty text-muted-foreground">
            Crear el perfil es gratis y se hace en dos minutos.
          </p>
          <Link
            href="/mi-negocio/nuevo"
            className="pulsable mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-extrabold text-primary-foreground"
          >
            Registrar mi negocio
            <ArrowRightIcon className="size-4" aria-hidden />
          </Link>
        </section>
      </div>
    </Pantalla>
  );
}

/**
 * Cómo sale lo tuyo: dos piezas de ejemplo con los componentes de verdad —un
 * boleto de «Solo hoy» y el cartel de una oferta—, para que el dueño vea su
 * negocio en la web antes de registrarse. Son ejemplos y lo dicen.
 */
function Muestras() {
  const ahora = new Date();
  const inicio = new Date(ahora.getTime() + 45 * 60_000);
  const ocurrencia = {
    dia: inicio.toISOString().slice(0, 10),
    inicio: inicio.toISOString(),
    fin: new Date(inicio.getTime() + 2 * 60 * 60_000).toISOString(),
    todoElDia: false,
  };
  const ejemplo = {
    id: "00000000-0000-4000-8000-000000000000",
    business_id: "00000000-0000-4000-8000-000000000000",
    type: "promotion" as const,
    title: "Pupusas de loroco al 2x1",
    body: null,
    image_url: null,
    product_id: null,
    starts_at: ahora.toISOString(),
    ends_at: null,
    schedule: "day" as const,
    occurs_on: ocurrencia.dia,
    weekdays: null,
    time_start: null,
    duration_minutes: null,
    status: "published" as const,
    is_hidden: false,
    hidden_note: null,
    created_at: ahora.toISOString(),
    updated_at: ahora.toISOString(),
    created_by: null,
    product: null,
    promotion: {
      post_id: "00000000-0000-4000-8000-000000000000",
      post_type: "promotion" as const,
      discount_type: "freebie" as const,
      discount_value: null,
      promo_price: null,
      conditions: null,
      code: null,
      stock: null,
      created_at: ahora.toISOString(),
      updated_at: ahora.toISOString(),
    },
    business: {
      id: "00000000-0000-4000-8000-000000000000",
      slug: "tu-negocio",
      name: "Tu negocio",
      logo_url: null,
      is_verified: true,
      whatsapp: null,
    },
  };

  return (
    <div
      inert
      className="relative mx-auto w-full max-w-sm select-none md:max-w-md"
    >
      <p className="mb-3 text-center text-sm font-bold text-muted-foreground md:text-left">
        Así sale lo tuyo
      </p>
      <div className="grid gap-5">
        <TarjetaMomento
          post={ejemplo}
          ahora={ahora}
          className="mx-auto w-[72%] -rotate-3"
        />
        <Boleto
          post={{
            ...ejemplo,
            title: "Música en vivo esta noche",
            type: "event",
            promotion: null,
          }}
          ocurrencia={ocurrencia}
          ahora={ahora}
          className="rotate-1 shadow-tarjeta"
        />
      </div>
    </div>
  );
}
/** Lo que incluye Gratis, con sus cifras si la base de datos las dio. */
function incluyeGratis(limites: FreePlanLimits | null): string[] {
  if (!limites) {
    return [
      "Perfil con fotos, horarios y contacto",
      "Publicaciones, promociones y catálogo, con un límite de cada uno",
      "Estadísticas de la última semana",
      "Cartel con código QR",
    ];
  }

  const { posts, promotions, products, audienceDays } = limites;
  return [
    "Perfil con fotos, horarios y contacto",
    `Hasta ${posts} publicaciones a la vez, ${promotions === 1 ? "una de ellas promoción" : `${promotions} de ellas promociones`}`,
    `Hasta ${products} productos en el catálogo`,
    `Estadísticas de los últimos ${audienceDays} días`,
    "Cartel con código QR",
  ];
}

function Ventaja({
  icono: Icono,
  titulo,
  children,
}: {
  icono: typeof StoreIcon;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-4 rounded-[1.6rem] bg-card p-5 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset sm:flex-col sm:gap-0 sm:p-6">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-foreground">
        <Icono className="size-6" strokeWidth={2.2} aria-hidden />
      </span>
      <div>
        <h3 className="text-lg leading-tight font-black sm:mt-4 sm:text-xl">
          {titulo}
        </h3>
        <p className="mt-1.5 text-[0.95rem] text-pretty text-muted-foreground">
          {children}
        </p>
      </div>
    </li>
  );
}

function Plan({
  nombre,
  precio,
  detalle,
  incluye,
  destacado = false,
  children,
}: {
  nombre: string;
  precio: string;
  detalle: string;
  incluye: string[];
  destacado?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative flex flex-col gap-6 rounded-[1.75rem] bg-card p-6 text-card-foreground shadow-tarjeta sm:p-8",
        destacado
          ? "ring-[3px] ring-marca-ambar ring-inset"
          : "ring-1 ring-border/60 ring-inset",
      )}
    >
      <div>
        <h3 className="flex items-center gap-2 text-2xl font-black">
          {nombre}
          {destacado && <Chispas className="size-5" />}
        </h3>
        <p className="mt-3 flex items-baseline gap-2">
          <span className="font-display text-[3.25rem] leading-none font-black tracking-tight">
            {precio}
          </span>
          <span className="text-sm font-semibold text-muted-foreground">
            {detalle}
          </span>
        </p>
      </div>
      <ul className="grid gap-2.5 text-[0.95rem]">
        {incluye.map((linea) => (
          <li key={linea} className="flex items-start gap-2.5">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent">
              <CheckIcon className="size-3.5" strokeWidth={3} aria-hidden />
            </span>
            {linea}
          </li>
        ))}
      </ul>
      <div className="mt-auto grid gap-3">{children}</div>
    </div>
  );
}

function Paso({
  n,
  titulo,
  ultimo = false,
  children,
}: {
  n: number;
  titulo: string;
  ultimo?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="relative flex gap-4 md:flex-col md:gap-0">
      {/* El hilo que une los pasos: vertical en el móvil, horizontal en el
          ordenador. */}
      {!ultimo && (
        <span
          aria-hidden
          className="absolute top-12 bottom-[-1.5rem] left-[1.4rem] w-[3px] rounded-full bg-border md:top-[1.4rem] md:right-[-1.25rem] md:bottom-auto md:left-14 md:h-[3px] md:w-auto"
        />
      )}
      <span className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-foreground font-display text-xl font-black text-background">
        {n}
      </span>
      <div className="pt-1 md:pt-4">
        <h3 className="text-xl leading-tight font-black">{titulo}</h3>
        <p className="mt-1 text-[0.95rem] text-pretty text-muted-foreground">
          {children}
        </p>
      </div>
    </li>
  );
}

/**
 * Una pregunta que se abre al tocarla. `<details>` nativo, como el aviso de
 * un problema (Fase 7): teclado y lector de pantalla sin librería. Donde el
 * navegador lo sabe hacer, la respuesta se despliega en vez de aparecer de
 * golpe (`.desplegable`, en `globals.css`).
 */
function Pregunta({
  titulo,
  children,
}: {
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <details className="desplegable group rounded-[1.4rem] bg-card px-5 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-[1.05rem] font-black [&::-webkit-details-marker]:hidden">
        {titulo}
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary transition-[rotate,background-color] duration-300 ease-muelle group-open:rotate-45 group-open:bg-primary">
          <PlusIcon className="size-4" strokeWidth={2.6} aria-hidden />
        </span>
      </summary>
      <p className="pb-5 text-pretty text-muted-foreground">{children}</p>
    </details>
  );
}
