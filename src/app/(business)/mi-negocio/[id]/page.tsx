import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import {
  ArrowLeftIcon,
  ChartNoAxesColumnIcon,
  ChevronRightIcon,
  ClockIcon,
  ExternalLinkIcon,
  MegaphoneIcon,
  PackageIcon,
  PackagePlusIcon,
  PencilIcon,
  QrCodeIcon,
  SparklesIcon,
  StoreIcon,
  TrendingDownIcon,
  TrendingUpIcon,
} from "lucide-react";
import { cn } from "cn";

import { Flash } from "@/components/form/flash";
import { Pantalla } from "@/components/layout/pantalla";
import { ShareButton } from "@/components/share/share-button";
import { Button } from "@/components/ui/button";
import { getAudienceTotals, variacion } from "@/features/analytics";
import {
  BusinessStatusBadge,
  EstadoApertura,
  ProfileChecklist,
  VerifiedBadge,
  pasosDelPerfil,
  requireMyBusiness,
} from "@/features/businesses";
import {
  PRO_BENEFITS,
  PRO_MONTHLY_PRICE,
  PlanBadge,
  PlanExpiryNotice,
  avisoDePlan,
  formatUsd,
  getLastPaidEnd,
  getPlanStatus,
  type PlanQuota,
} from "@/features/plans";
import { formatDate } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Panel del negocio",
};

/** Explicación del estado, en lenguaje del negocio y no de la base de datos. */
const EXPLICACION_ESTADO = {
  pending:
    "Tu negocio está en revisión. Mientras tanto puedes completar su perfil y preparar publicaciones; todavía no aparece en el directorio.",
  approved:
    "Tu negocio está publicado y cualquiera puede encontrarlo en el directorio.",
  rejected:
    "Tu negocio no fue admitido. Revisa los datos y ponte en contacto con nosotros.",
  suspended: "Tu negocio está suspendido y no es visible para el público.",
} as const;

/**
 * El panel de un negocio, como tablero.
 *
 * Lo que un dueño viene a hacer casi siempre es publicar algo o mirar
 * cuánta gente lo vio. Por eso arriba van las acciones y los números de la
 * semana, y al lado lo que le falta al perfil para funcionar mejor. Las
 * pantallas de gestión quedan a un toque, en una lista (ADR 0027).
 */
export default async function PanelNegocioPage(
  props: PageProps<"/mi-negocio/[id]">,
) {
  const { id } = await props.params;
  const { business, role } = await requireMyBusiness(id);
  const searchParams = await props.searchParams;

  const [plan, audiencia, ultimoFin] = await Promise.all([
    getPlanStatus(business.id),
    getAudienceTotals(business.id, 7),
    getLastPaidEnd(business.id),
  ]);

  const pasos = pasosDelPerfil(business, {
    productos: plan.products.used,
    vigentes: plan.posts.used,
  });
  const base = `/mi-negocio/${business.id}`;

  return (
    <Pantalla className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 sm:pt-10">
      <Flash clave={searchParams.hecho} />

      <Link
        href="/mi-negocio"
        className="-ml-3 hidden w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        Mis negocios
      </Link>

      {/* --- Quién --------------------------------------------------------- */}
      <header className="flex flex-wrap items-center gap-x-5 gap-y-4 md:mt-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-[1.6rem] bg-accent shadow-tarjeta ring-1 ring-border/60">
          {business.logo_url ? (
            <Image
              src={business.logo_url}
              alt=""
              fill
              sizes="80px"
              className="object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-marca-brasa">
              <StoreIcon className="size-8" aria-hidden />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <BusinessStatusBadge status={business.status} />
            <PlanBadge plan={plan.plan} />
            {business.is_verified && <VerifiedBadge />}
          </div>
          <h1
            data-titulo={business.name}
            className="mt-2 text-[2rem] leading-[0.95] font-black tracking-[-0.03em] sm:text-5xl"
          >
            {business.name}
          </h1>
          <EstadoApertura tramos={business.hours} className="mt-1" />
        </div>

        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Button asChild variant="outline">
            <Link href={`/negocios/${business.slug}`}>
              <ExternalLinkIcon aria-hidden />
              {business.status === "approved" ? "Ver perfil" : "Vista previa"}
            </Link>
          </Button>
          <ShareButton
            path={`/negocios/${business.slug}`}
            titulo={business.name}
            texto={`${business.name} en ¿Qué hay hoy?`}
          />
        </div>
      </header>

      <div className="mt-6 empty:hidden">
        <PlanExpiryNotice
          aviso={avisoDePlan(plan.plan, plan.proUntil, ultimoFin)}
          businessId={business.id}
          businessName={business.name}
        />
      </div>

      {business.status !== "approved" && (
        <div
          className={cn(
            "mt-6 rounded-[1.6rem] border p-5",
            business.status === "pending"
              ? "border-primary/50 bg-accent"
              : "border-destructive/30 bg-destructive/5",
          )}
        >
          <p className="font-semibold">{EXPLICACION_ESTADO[business.status]}</p>
          {business.status_note && (
            <p className="mt-2 text-sm text-muted-foreground">
              Nota de la plataforma: {business.status_note}
            </p>
          )}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="grid min-w-0 grid-cols-1 content-start gap-6">
          {/* --- Qué hacer ahora -------------------------------------------- */}
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3">
            <Accion
              href={`${base}/publicaciones/nuevo`}
              icono={MegaphoneIcon}
              titulo="Publicar algo"
              detalle="Promoción, novedad o evento"
              principal
            />
            <Accion
              href={`${base}/productos/nuevo`}
              icono={PackagePlusIcon}
              titulo="Añadir producto"
              detalle="Al catálogo"
            />
            <Accion
              href={`${base}/horarios`}
              icono={ClockIcon}
              titulo="Horarios"
              detalle="Cuándo abres"
            />
            <Accion
              href={`${base}/editar`}
              icono={PencilIcon}
              titulo="Datos"
              detalle="Contacto, fotos, ubicación"
            />
          </div>

          {/* --- La semana ---------------------------------------------------- */}
          <section>
            <h2 className="sello mb-3 text-muted-foreground">Últimos 7 días</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Cifra
                titulo="Te vieron"
                valor={audiencia.personas}
                unidad={audiencia.personas === 1 ? "persona" : "personas"}
                cambio={variacion(
                  audiencia.personas,
                  audiencia.personasPrevias,
                )}
              />
              <Cifra
                titulo="Te contactaron"
                valor={audiencia.contactos}
                unidad={audiencia.contactos === 1 ? "persona" : "personas"}
                cambio={variacion(
                  audiencia.contactos,
                  audiencia.contactosPrevios,
                )}
              />
              <Cupo titulo="Publicaciones vigentes" cupo={plan.posts} />
              <Cupo titulo="Productos" cupo={plan.products} />
            </div>
          </section>

          {/* --- Todo lo demás ------------------------------------------------ */}
          <nav
            aria-label="Gestión del negocio"
            className="grid grid-cols-1 gap-0.5 rounded-[1.6rem] bg-card p-2 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset"
          >
            <Fila
              href={`${base}/publicaciones`}
              icono={MegaphoneIcon}
              titulo="Publicaciones"
              detalle="Lo publicado, lo programado y los borradores."
            />
            <Fila
              href={`${base}/productos`}
              icono={PackageIcon}
              titulo="Catálogo"
              detalle="Lo que vendes, con precio y disponibilidad."
            />
            <Fila
              href={`${base}/audiencia`}
              icono={ChartNoAxesColumnIcon}
              titulo="Audiencia"
              detalle="Cuánta gente te ve y cómo te contacta."
            />
            <Fila
              href={`${base}/cartel`}
              icono={QrCodeIcon}
              titulo="Cartel con código QR"
              detalle="Imprímelo para tu mostrador: lleva directo a tu perfil."
            />
            <Fila
              href={`${base}/plan`}
              icono={SparklesIcon}
              titulo="Plan"
              detalle={
                plan.plan === "pro" && plan.proUntil
                  ? `Pro pagado hasta el ${formatDate(plan.proUntil)}.`
                  : "Plan Gratis. Mira lo que añade Pro."
              }
            />
          </nav>
        </div>

        <aside className="grid min-w-0 grid-cols-1 content-start gap-6">
          <ProfileChecklist pasos={pasos} />

          {plan.plan === "free" && (
            <section className="marca-grano relative overflow-hidden rounded-[1.6rem] bg-primary p-6 text-primary-foreground">
              <p className="sello">Plan Pro</p>
              <p className="mt-2 font-display text-2xl leading-tight font-black">
                Publica sin límites por {formatUsd(PRO_MONTHLY_PRICE)} al mes.
              </p>
              <ul className="mt-4 grid gap-1.5 text-sm">
                {PRO_BENEFITS.map((beneficio) => (
                  <li key={beneficio} className="flex gap-2">
                    <SparklesIcon
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden
                    />
                    {beneficio}
                  </li>
                ))}
              </ul>
              <Button asChild variant="tinta" className="mt-5 w-full">
                <Link href={`${base}/plan`}>Ver el plan Pro</Link>
              </Button>
            </section>
          )}
        </aside>
      </div>

      <p className="mt-10 text-sm text-muted-foreground">
        Tu rol en este negocio es {role === "owner" ? "propietario" : role}.
      </p>
    </Pantalla>
  );
}

function Accion({
  href,
  icono: Icono,
  titulo,
  detalle,
  principal = false,
}: {
  href: string;
  icono: typeof MegaphoneIcon;
  titulo: string;
  detalle: string;
  principal?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "tarjeta-marca pulsable flex gap-3 rounded-[1.6rem] p-4",
        principal
          ? "col-span-3 items-center bg-primary text-primary-foreground shadow-tarjeta sm:col-span-1 sm:flex-col sm:items-start"
          : "flex-col bg-card text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset",
      )}
    >
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-2xl",
          principal
            ? "size-12 bg-marca-tinta text-marca-papel sm:size-10"
            : "size-10 bg-accent",
        )}
      >
        <Icono className="size-5" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-[1.05rem] leading-tight font-black">
          {titulo}
        </span>
        <span
          className={cn(
            "mt-0.5 block text-xs",
            principal ? "opacity-75" : "text-muted-foreground max-sm:hidden",
          )}
        >
          {detalle}
        </span>
      </span>
    </Link>
  );
}

function Cifra({
  titulo,
  valor,
  unidad,
  cambio,
}: {
  titulo: string;
  valor: number;
  unidad: string;
  cambio: number | null;
}) {
  return (
    <div className="rounded-[1.6rem] bg-card p-4 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset">
      <p className="text-sm font-semibold text-muted-foreground">{titulo}</p>
      <p className="mt-1.5 font-display text-[2.1rem] leading-none font-black tabular-nums">
        {valor}
      </p>
      <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
        {cambio !== null && cambio !== 0 && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 font-semibold",
              cambio > 0 ? "text-abierto" : "text-foreground",
            )}
          >
            {cambio > 0 ? (
              <TrendingUpIcon className="size-3.5" aria-hidden />
            ) : (
              <TrendingDownIcon className="size-3.5" aria-hidden />
            )}
            {cambio > 0 ? "+" : ""}
            {cambio}%
          </span>
        )}
        {unidad}
      </p>
    </div>
  );
}

function Cupo({ titulo, cupo }: { titulo: string; cupo: PlanQuota }) {
  const lleno = cupo.limit !== null && cupo.used >= cupo.limit;
  return (
    <div className="rounded-[1.6rem] bg-card p-4 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset">
      <p className="text-sm font-semibold text-muted-foreground">{titulo}</p>
      <p className="mt-1.5 font-display text-[2.1rem] leading-none font-black tabular-nums">
        {cupo.used}
        {cupo.limit !== null && (
          <span className="text-base text-muted-foreground">/{cupo.limit}</span>
        )}
      </p>
      <p className="mt-1.5 text-xs text-muted-foreground">
        {cupo.limit === null
          ? "sin límite"
          : lleno
            ? "cupo lleno"
            : `quedan ${cupo.limit - cupo.used}`}
      </p>
    </div>
  );
}

function Fila({
  href,
  icono: Icono,
  titulo,
  detalle,
}: {
  href: string;
  icono: typeof MegaphoneIcon;
  titulo: string;
  detalle: string;
}) {
  return (
    <Link
      href={href}
      className="pulsable group flex items-center gap-4 rounded-[1.2rem] px-3 py-3 transition-colors hover:bg-muted"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-accent">
        <Icono className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-extrabold">{titulo}</span>
        <span className="block truncate text-sm text-muted-foreground">
          {detalle}
        </span>
      </span>
      <ChevronRightIcon
        className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}
