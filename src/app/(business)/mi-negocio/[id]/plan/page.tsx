import type { Metadata } from "next";
import Link from "next/link";

import { CheckIcon, MessageCircleIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Pantalla } from "@/components/layout/pantalla";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { siteConfig } from "@/config/site";
import { requireMyBusiness } from "@/features/businesses";
import {
  PRO_BENEFITS,
  PRO_MONTHLY_PRICE,
  PlanBadge,
  PlanExpiryNotice,
  QuotaMeter,
  SubscriptionList,
  avisoDePlan,
  formatUsd,
  getPlanStatus,
  getSubscriptions,
} from "@/features/plans";
import { formatDate } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Tu plan",
};

/**
 * El plan del negocio: qué tiene, cuánto lleva usado y cómo pasar a Pro.
 *
 * El cobro es manual (ADR 0025): no hay botón de pagar, hay una forma de
 * pedirlo. Cuando llegue la pasarela, el botón irá aquí mismo.
 */
export default async function PlanPage(
  props: PageProps<"/mi-negocio/[id]/plan">,
) {
  const { id } = await props.params;
  const { business } = await requireMyBusiness(id);

  const [plan, pagos] = await Promise.all([
    getPlanStatus(business.id),
    getSubscriptions(business.id),
  ]);

  const esPro = plan.plan === "pro";
  const ultimoFin =
    pagos
      .filter((pago) => !pago.voided_at)
      .map((pago) => pago.ends_at)
      .sort()
      .at(-1) ?? null;
  const aviso = avisoDePlan(plan.plan, plan.proUntil, ultimoFin);
  const whatsapp = siteConfig.contact.whatsapp;
  const mensaje = encodeURIComponent(
    `Hola, quiero ${esPro ? "renovar" : "contratar"} el plan Pro para «${business.name}».`,
  );

  return (
    <Pantalla className="mx-auto grid w-full max-w-3xl gap-6 px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <div>
        <Link
          href={`/mi-negocio/${business.id}`}
          className="-ml-3 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
        >
          ← {business.name}
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h1 className="text-[2.2rem] leading-[0.95] font-black tracking-[-0.03em] sm:text-5xl">
            Tu plan
          </h1>
          <PlanBadge plan={plan.plan} />
        </div>
        {esPro && plan.proUntil && (
          <p className="mt-1 text-sm text-muted-foreground">
            Pagado hasta el {formatDate(plan.proUntil)}. Después vuelves al plan
            Gratis sin perder nada de lo publicado.
          </p>
        )}
      </div>

      <PlanExpiryNotice
        aviso={aviso}
        businessId={business.id}
        businessName={business.name}
        conEnlaceAlPlan={false}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Lo que llevas usado</CardTitle>
          <CardDescription>
            {esPro
              ? "Con Pro no hay límites. Te lo enseñamos igual, por si te sirve."
              : "Cuenta lo que está publicado y sin terminar. Lo archivado, los borradores y lo que ya caducó no ocupan sitio."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <QuotaMeter label="Publicaciones vigentes" quota={plan.posts} />
          <QuotaMeter label="Promociones vigentes" quota={plan.promotions} />
          <QuotaMeter label="Productos en el catálogo" quota={plan.products} />
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span>Audiencia</span>
            <span className="text-muted-foreground">
              {plan.audienceDays === null
                ? "7, 30 y 90 días, con detalle"
                : `Totales de los últimos ${plan.audienceDays} días`}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className={esPro ? undefined : "border-primary/50"}>
        <CardHeader>
          <CardTitle>
            Plan Pro · {formatUsd(PRO_MONTHLY_PRICE)}{" "}
            <span className="text-base font-normal text-muted-foreground">
              al mes
            </span>
          </CardTitle>
          <CardDescription>
            Para el negocio que publica todos los días y quiere saber qué le
            funciona.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <ul className="grid gap-2">
            {PRO_BENEFITS.map((beneficio) => (
              <li key={beneficio} className="flex gap-2 text-sm">
                <CheckIcon
                  className="mt-0.5 size-4 shrink-0 text-marca-brasa"
                  aria-hidden
                />
                {beneficio}
              </li>
            ))}
          </ul>

          <div className="grid gap-2 border-t pt-4">
            <p className="text-sm text-muted-foreground">
              Por ahora el pago se hace por transferencia o en efectivo.
              Escríbenos y te decimos cómo; en cuanto lo recibamos, activamos tu
              plan.
            </p>
            {whatsapp && (
              <Button asChild className="justify-self-start">
                <a
                  href={`https://wa.me/${whatsapp}?text=${mensaje}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircleIcon aria-hidden />
                  {esPro ? "Renovar por WhatsApp" : "Pedir Pro por WhatsApp"}
                </a>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {pagos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tus pagos</CardTitle>
          </CardHeader>
          <CardContent>
            <SubscriptionList subscriptions={pagos} />
          </CardContent>
        </Card>
      )}
    </Pantalla>
  );
}
