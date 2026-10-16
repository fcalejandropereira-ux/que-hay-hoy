import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import {
  ChevronRightIcon,
  ImageIcon,
  MegaphoneIcon,
  PlusIcon,
} from "lucide-react";

import { Chispas } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Flash } from "@/components/form/flash";
import { Button } from "@/components/ui/button";
import { Pantalla } from "@/components/layout/pantalla";
import { requireMyBusiness } from "@/features/businesses";
import { PlanLimitNotice, getPlanStatus, hasRoom } from "@/features/plans";
import {
  PLANTILLAS,
  POST_TYPE_LABEL,
  VIGENCIA_LABEL,
  cuandoEs,
  getBusinessPosts,
  postVigencia,
} from "@/features/posts";
import { formatDateTime } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Publicaciones",
};

export default async function PublicacionesPage(
  props: PageProps<"/mi-negocio/[id]/publicaciones">,
) {
  const { id } = await props.params;
  const { business } = await requireMyBusiness(id);
  const [posts, plan] = await Promise.all([
    getBusinessPosts(business.id),
    getPlanStatus(business.id),
  ]);
  const searchParams = await props.searchParams;

  return (
    <Pantalla className="mx-auto w-full max-w-3xl px-4 pt-5 pb-8 sm:px-6 sm:py-12">
      <Link
        href={`/mi-negocio/${business.id}`}
        className="-ml-3 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
      >
        ← {business.name}
      </Link>

      <div className="mt-4">
        <Flash clave={searchParams.hecho} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[2.2rem] leading-[0.95] font-black tracking-[-0.03em] sm:text-5xl">
            Publicaciones
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Lo que es de un día —o se repite cada semana— sale también en «Solo
            hoy».
            {plan.posts.limit !== null &&
              ` Vigentes: ${plan.posts.used} de ${plan.posts.limit}.`}
          </p>
        </div>

        <Button asChild>
          <Link href={`/mi-negocio/${business.id}/publicaciones/nuevo`}>
            <PlusIcon aria-hidden />
            Nueva publicación
          </Link>
        </Button>
      </div>

      {/* Atajos a las plantillas: el menú del día en dos toques. */}
      <nav
        aria-label="Publicar con una plantilla"
        className="mt-5 flex flex-wrap items-center gap-2"
      >
        <span className="text-sm text-muted-foreground">Rápido:</span>
        {PLANTILLAS.map((plantilla) => (
          <Link
            key={plantilla.id}
            href={`/mi-negocio/${business.id}/publicaciones/nuevo?plantilla=${plantilla.id}`}
            className="rounded-full border border-border bg-card px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-muted"
          >
            {plantilla.nombre}
          </Link>
        ))}
      </nav>

      {!hasRoom(plan.posts) && (
        <div className="mt-6">
          <PlanLimitNotice businessId={business.id}>
            Tienes {plan.posts.used} publicaciones vigentes, el máximo del plan
            Gratis. Puedes guardar borradores; para publicar otra, archiva una o
            pásate a Pro.
          </PlanLimitNotice>
        </div>
      )}

      <div className="mt-8 grid gap-3">
        {posts.length === 0 ? (
          <div className="grid justify-items-center gap-3 rounded-[1.75rem] border-2 border-dashed border-border px-6 py-16 text-center">
            <MegaphoneIcon
              className="size-6 text-muted-foreground"
              aria-hidden
            />
            <p className="text-sm text-muted-foreground">
              Cuenta lo que pasa hoy en tu negocio.
            </p>
          </div>
        ) : (
          posts.map((post) => {
            const vigencia = postVigencia(post);

            return (
              <Link
                key={post.id}
                href={`/mi-negocio/${business.id}/publicaciones/${post.id}`}
                className="tarjeta-marca group flex items-start gap-4 rounded-[1.6rem] bg-card p-3 pr-2 text-card-foreground shadow-tarjeta ring-1 ring-border/60 ring-inset"
              >
                <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-secondary">
                  {post.image_url ? (
                    <Image
                      src={post.image_url}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                      <ImageIcon className="size-5" aria-hidden />
                    </div>
                  )}
                </div>

                <div className="grid min-w-0 flex-1 gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">
                      {POST_TYPE_LABEL[post.type]}
                    </Badge>
                    <Badge
                      variant={
                        vigencia === "retirada"
                          ? "destructive"
                          : vigencia === "activa"
                            ? "default"
                            : "secondary"
                      }
                    >
                      {VIGENCIA_LABEL[vigencia]}
                    </Badge>
                  </div>

                  <span className="font-semibold">{post.title}</span>

                  <span className="text-sm text-muted-foreground">
                    {cuandoEs(post) ??
                      `${formatDateTime(post.starts_at)}${post.ends_at ? ` — ${formatDateTime(post.ends_at)}` : ""}`}
                  </span>

                  {post.schedule !== "range" &&
                    (vigencia === "activa" || vigencia === "programada") && (
                      <span className="flex items-center gap-1.5 text-sm font-medium">
                        <Chispas className="size-3.5" />
                        {post.schedule === "weekly"
                          ? "Sale sola en «Solo hoy» los días que toca."
                          : "Sale en «Solo hoy» ese día."}
                      </span>
                    )}

                  {/*
                  Si la plataforma retiró la publicación, el negocio lee aquí
                  por qué. Enterarse de que algo tuyo dejó de verse y no poder
                  saber la razón es la peor versión de la moderación.
                */}
                  {post.is_hidden && (
                    <span className="text-sm text-muted-foreground">
                      La retiramos del público
                      {post.hidden_note ? `: «${post.hidden_note}»` : "."}
                    </span>
                  )}
                </div>

                <ChevronRightIcon
                  className="mt-7 size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            );
          })
        )}
      </div>
    </Pantalla>
  );
}
