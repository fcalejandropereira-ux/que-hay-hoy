import type { Metadata } from "next";
import Link from "next/link";

import {
  ArrowRightIcon,
  CalendarClockIcon,
  ChartColumnIcon,
  CheckIcon,
  ChevronDownIcon,
  MessageCircleIcon,
  QrCodeIcon,
  SearchIcon,
  StoreIcon,
} from "lucide-react";
import { cn } from "cn";

import { SectionTitle } from "@/components/brand/section-title";
import { Button, buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import {
  PRO_BENEFITS,
  PRO_MONTHLY_PRICE,
  formatUsd,
  getFreePlanLimits,
  type FreePlanLimits,
} from "@/features/plans";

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
    <div className="flex flex-col">
      {/* --- Portada ------------------------------------------------------ */}
      <section className="marca-grano relative overflow-hidden">
        <div className="mx-auto w-full max-w-6xl px-4 pt-10 pb-14 sm:px-6 sm:pt-16 sm:pb-20">
          <p className="sello flex items-center gap-2 text-muted-foreground">
            <StoreIcon className="size-4 text-marca-ambar" aria-hidden />
            Para negocios de {siteConfig.city.name}
          </p>
          <h1 className="mt-4 max-w-3xl text-[clamp(2.4rem,9vw,4.5rem)] leading-[0.95] font-black text-balance">
            Que la ciudad sepa lo que tienes hoy.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground sm:text-xl">
            Publica tus promociones, tus productos y lo que pasa hoy en tu
            negocio. La gente de {siteConfig.city.name} lo ve y te escribe por
            WhatsApp. Empezar es gratis.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/mi-negocio/nuevo">
                Registrar mi negocio gratis
                <ArrowRightIcon aria-hidden />
              </Link>
            </Button>
            {hablar && (
              <Button asChild size="lg" variant="outline">
                <a href={hablar} target="_blank" rel="noopener noreferrer">
                  <MessageCircleIcon aria-hidden />
                  Hablar por WhatsApp
                </a>
              </Button>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-6xl gap-20 px-4 sm:px-6">
        {/* --- Lo que consigues ------------------------------------------- */}
        <section className="grid gap-8">
          <SectionTitle
            titulo="Lo que consigues"
            lead="Todo esto viene con el plan Gratis."
          />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
        <section id="planes" className="grid scroll-mt-24 gap-8">
          <SectionTitle
            titulo="Planes y precios"
            lead="Empieza gratis. Pasa a Pro cuando lo necesites, y vuelve cuando quieras."
          />
          <div className="grid gap-5 md:grid-cols-2">
            <Plan
              nombre="Gratis"
              precio="$0"
              detalle="Para siempre"
              incluye={incluyeGratis(limites)}
            >
              <Button asChild variant="outline" className="w-full">
                <Link href="/mi-negocio/nuevo">Registrar mi negocio</Link>
              </Button>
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
                <Button asChild className="w-full">
                  <a href={pedirPro} target="_blank" rel="noopener noreferrer">
                    <MessageCircleIcon aria-hidden />
                    Pedir Pro por WhatsApp
                  </a>
                </Button>
              )}
              <p className="text-center text-sm text-pretty text-muted-foreground">
                Por transferencia o en efectivo. No se renueva solo. La primera
                vez, si en 8 días no te sirve, te devolvemos el dinero.
              </p>
            </Plan>
          </div>
        </section>

        {/* --- Cómo empezar ------------------------------------------------ */}
        <section className="grid gap-8">
          <SectionTitle titulo="Cómo empezar" />
          <ol className="grid gap-4 md:grid-cols-3">
            <Paso n={1} titulo="Crea tu cuenta">
              Con tu nombre y tu correo. Te llega un correo para confirmarla.
            </Paso>
            <Paso n={2} titulo="Registra tu negocio">
              Nombre, categoría y dirección. Lo revisamos antes de publicarlo y,
              mientras tanto, puedes completar fotos, horarios y catálogo.
            </Paso>
            <Paso n={3} titulo="Publica lo de hoy">
              Una promoción, el menú del día o un evento. Desde el teléfono, en
              un par de minutos.
            </Paso>
          </ol>
        </section>

        {/* --- Preguntas --------------------------------------------------- */}
        <section className="grid gap-8">
          <SectionTitle titulo="Preguntas frecuentes" />
          <div className="grid gap-3">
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
              className="font-semibold text-foreground underline underline-offset-2"
            >
              condiciones para negocios
            </Link>
            .
          </p>
        </section>

        {/* --- Cierre ------------------------------------------------------ */}
        <section className="dark marca-grano overflow-hidden rounded-[2rem] bg-background p-8 text-center text-foreground sm:p-12">
          <h2 className="text-3xl leading-tight font-black text-balance sm:text-4xl">
            Tu negocio, en la cartelera de {siteConfig.city.name}.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-pretty text-muted-foreground">
            Crear el perfil es gratis y se hace en dos minutos.
          </p>
          <Link
            href="/mi-negocio/nuevo"
            className={cn(buttonVariants({ size: "lg" }), "mt-7")}
          >
            Registrar mi negocio
            <ArrowRightIcon aria-hidden />
          </Link>
        </section>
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
    <li className="rounded-3xl border border-border bg-card p-5 sm:p-6">
      <Icono className="size-7 text-marca-brasa" aria-hidden />
      <h3 className="mt-4 text-xl font-extrabold">{titulo}</h3>
      <p className="mt-2 text-sm text-pretty text-muted-foreground">
        {children}
      </p>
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
        "flex flex-col gap-6 rounded-3xl border bg-card p-6 sm:p-8",
        destacado ? "border-2 border-marca-ambar" : "border-border",
      )}
    >
      <div>
        <h3 className="text-2xl font-black">{nombre}</h3>
        <p className="mt-3 flex items-baseline gap-2">
          <span className="font-display text-5xl font-black">{precio}</span>
          <span className="text-sm text-muted-foreground">{detalle}</span>
        </p>
      </div>
      <ul className="grid gap-2.5 text-sm">
        {incluye.map((linea) => (
          <li key={linea} className="flex items-start gap-2">
            <CheckIcon
              className="mt-0.5 size-4 shrink-0 text-marca-brasa"
              aria-hidden
            />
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
  children,
}: {
  n: number;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-4 rounded-3xl border border-border bg-card p-5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-foreground font-display text-lg font-black text-background">
        {n}
      </span>
      <div>
        <h3 className="text-lg font-extrabold">{titulo}</h3>
        <p className="mt-1 text-sm text-pretty text-muted-foreground">
          {children}
        </p>
      </div>
    </li>
  );
}

/**
 * Una pregunta que se abre al tocarla. `<details>` nativo, como el aviso de
 * un problema (Fase 7): teclado y lector de pantalla sin librería.
 */
function Pregunta({
  titulo,
  children,
}: {
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group rounded-2xl border border-border bg-card px-5 py-4 open:pb-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display font-extrabold [&::-webkit-details-marker]:hidden">
        {titulo}
        <ChevronDownIcon
          className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden
        />
      </summary>
      <p className="mt-3 text-pretty text-muted-foreground">{children}</p>
    </details>
  );
}
