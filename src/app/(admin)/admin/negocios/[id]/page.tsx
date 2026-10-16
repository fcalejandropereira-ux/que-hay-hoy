import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ExternalLinkIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Pantalla } from "@/components/layout/pantalla";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BusinessStatusBadge, VerifiedBadge } from "@/features/businesses";
import {
  ModerationLog,
  PostModerationForm,
  ReviewBusinessForm,
  getBusinessForReview,
  getModerationLog,
  getPostsForReview,
  requireAdmin,
} from "@/features/moderation";
import {
  PlanBadge,
  SubscriptionForm,
  SubscriptionList,
  getPlanStatus,
  getSubscriptions,
} from "@/features/plans";
import { formatDate } from "@/lib/datetime";

export async function generateMetadata(
  props: PageProps<"/admin/negocios/[id]">,
): Promise<Metadata> {
  const { id } = await props.params;
  const business = await getBusinessForReview(id);

  return { title: `${business?.name ?? "Negocio"} · Administración` };
}

/**
 * La ficha de revisión.
 *
 * Reúne en una pantalla todo lo que hace falta para decidir: los datos que
 * declaró el negocio, lo que ha publicado y lo que ya se decidió sobre él
 * antes. Sin eso, aprobar es pulsar un botón a ciegas.
 */
export default async function AdminNegocioPage(
  props: PageProps<"/admin/negocios/[id]">,
) {
  const currentUserId = await requireAdmin();
  const { id } = await props.params;

  const business = await getBusinessForReview(id);
  if (!business) notFound();

  const [suyas, log, plan, pagos] = await Promise.all([
    getPostsForReview({ businessId: id, limit: 20 }),
    getModerationLog(10, id),
    getPlanStatus(id),
    getSubscriptions(id),
  ]);

  const datos: { label: string; value: string | null }[] = [
    { label: "Dirección", value: business.address },
    { label: "Teléfono", value: business.phone },
    { label: "WhatsApp", value: business.whatsapp },
    { label: "Sitio web", value: business.website },
    { label: "Instagram", value: business.instagram },
    { label: "Facebook", value: business.facebook },
    {
      label: "Ubicación",
      value:
        business.latitude !== null && business.longitude !== null
          ? `${business.latitude}, ${business.longitude}`
          : null,
    },
  ];

  return (
    <Pantalla className="mx-auto grid w-full max-w-3xl gap-6 px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <div>
        <Link
          href="/admin/negocios"
          className="-ml-3 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
        >
          ← Negocios
        </Link>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h1 className="text-[2.2rem] leading-[0.95] font-black tracking-[-0.03em] sm:text-5xl">
            {business.name}
          </h1>
          <BusinessStatusBadge status={business.status} />
          {business.is_verified && <VerifiedBadge />}
          {business.category && (
            <Badge variant="outline">{business.category.name}</Badge>
          )}
        </div>

        <p className="mt-1 text-sm text-muted-foreground">
          Registrado el {formatDate(business.created_at)}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lo que declara</CardTitle>
          <CardDescription>
            Datos tal como los escribió el negocio.
            {business.status === "approved" && (
              <>
                {" "}
                <Link
                  href={`/negocios/${business.slug}`}
                  className="inline-flex items-center gap-1 underline underline-offset-4"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ver el perfil público
                  <ExternalLinkIcon className="size-3" aria-hidden />
                </Link>
              </>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {business.description && (
            <p className="text-sm whitespace-pre-line">
              {business.description}
            </p>
          )}

          <dl className="grid gap-2 text-sm">
            {datos.map((dato) => (
              <div key={dato.label} className="flex gap-2">
                <dt className="w-28 shrink-0 text-muted-foreground">
                  {dato.label}
                </dt>
                <dd className="min-w-0 break-words">
                  {dato.value ?? (
                    <span className="text-muted-foreground">Sin dato</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      {business.status_note && (
        <Card>
          <CardHeader>
            <CardTitle>Motivo registrado</CardTitle>
            <CardDescription>
              Es lo que el negocio está leyendo ahora mismo en su panel.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm">«{business.status_note}»</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Decisión</CardTitle>
        </CardHeader>
        <CardContent>
          <ReviewBusinessForm
            businessId={business.id}
            status={business.status}
            isVerified={business.is_verified}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Plan</CardTitle>
            <PlanBadge plan={plan.plan} />
          </div>
          <CardDescription>
            {plan.plan === "pro" && plan.proUntil
              ? `Pagado hasta el ${formatDate(plan.proUntil)}. Un pago nuevo se suma a continuación, no pisa los días que quedan.`
              : "Registra aquí un pago recibido por transferencia o en efectivo. El plan cambia en cuanto se guarda."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <SubscriptionForm businessId={business.id} />
          <div className="border-t pt-6">
            <SubscriptionList subscriptions={pagos} canVoid />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lo que ha publicado</CardTitle>
          <CardDescription>
            Solo lo que llegó a publicarse. Los borradores no se ven desde aquí:
            moderar lo que un negocio todavía no ha enseñado a nadie no es
            moderar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {suyas.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay publicaciones.
            </p>
          ) : (
            <ul className="grid gap-4">
              {suyas.map((post) => (
                <li
                  key={post.id}
                  className="grid gap-2 border-b border-border pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{post.title}</span>
                    {post.is_hidden && (
                      <Badge variant="destructive">Retirada</Badge>
                    )}
                  </div>

                  {post.body && (
                    <p className="line-clamp-3 text-sm text-muted-foreground">
                      {post.body}
                    </p>
                  )}

                  {post.hidden_note && (
                    <p className="text-sm text-muted-foreground">
                      Motivo: «{post.hidden_note}»
                    </p>
                  )}

                  <PostModerationForm
                    postId={post.id}
                    isHidden={post.is_hidden}
                  />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historial</CardTitle>
          <CardDescription>
            Lo que ya se decidió sobre este negocio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ModerationLog entries={log} currentUserId={currentUserId} />
        </CardContent>
      </Card>
    </Pantalla>
  );
}
